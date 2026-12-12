"use client";

import type { AuthError, Session } from "@supabase/supabase-js";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ajustesBase, type AjustesCatedra } from "./catalogo";
import { useCatedra, type CursoAlumno, type CursoDocente } from "./catedra";
import { useStore } from "./store";
import { supabase } from "./supabase";
import type { ResumenSesion } from "./types";

/*
 * Cuenta y sincronización.
 *
 * La app es local primero: todo vive en localStorage y funciona sin conexión ni cuenta.
 * Con sesión iniciada, una copia del progreso (y del borrador de la cátedra) se guarda en
 * `progresos`, y cada audiencia cerrada se registra en `resultados` para el docente del curso.
 * Entre dispositivos gana el último que guardó; la hora la pone el servidor.
 */

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
}

export interface CursoInscripto {
  id: string;
  nombre: string;
  ajustes: AjustesCatedra | null;
  publicado: number | null;
}

/** Lo que se guarda en la nube. */
export interface EstadoNube {
  version: 1;
  app: Record<string, unknown>;
  catedra: { ajustes: AjustesCatedra | null; cursoDocente: CursoDocente | null; cursoAlumno: CursoAlumno | null };
}

export type Sync = "inactiva" | "guardando" | "al-dia" | "error";

interface EstadoCuenta {
  /** Cuenta a la que pertenecen los datos de este navegador (null: datos sin cuenta). */
  duenoLocal: string | null;
  /** Hora del servidor del último guardado o descarga. */
  sincronizado: number | null;
  /** Hay cambios locales que todavía no se guardaron en la cuenta. */
  pendiente: boolean;
  /** Resultados ya enviados. */
  subidos: string[];

  listo: boolean;
  usuario: Usuario | null;
  sync: Sync;
  /** Este navegador tiene progreso sin cuenta y la cuenta ya tenía otro: decide la persona. */
  conflicto: { servidor: EstadoNube } | null;
  inscriptos: CursoInscripto[];
  dictados: CursoDocente[];
}

export const useCuenta = create<EstadoCuenta>()(
  persist(
    (): EstadoCuenta => ({
      duenoLocal: null,
      sincronizado: null,
      pendiente: false,
      subidos: [],
      listo: false,
      usuario: null,
      sync: "inactiva",
      conflicto: null,
      inscriptos: [],
      dictados: [],
    }),
    {
      name: "litigarg-cuenta",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ duenoLocal: s.duenoLocal, sincronizado: s.sincronizado, pendiente: s.pendiente, subidos: s.subidos }),
    },
  ),
);

/* ---------------------------------------------------------------- instantáneas */

function sinFunciones(o: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== "function"));
}

function instantanea(): EstadoNube {
  const { notificaciones: _n, ...app } = sinFunciones(useStore.getState());
  void _n;
  const c = useCatedra.getState();
  return { version: 1, app, catedra: { ajustes: c.ajustes, cursoDocente: c.cursoDocente, cursoAlumno: c.cursoAlumno } };
}

let aplicando = false;
let ultimoSubido = "";

function aplicar(e: EstadoNube) {
  aplicando = true;
  try {
    useStore.getState().reiniciar();
    useStore.setState({ ...(e.app as Partial<ReturnType<typeof useStore.getState>>), notificaciones: [] });
    useCatedra.setState({
      ajustes: e.catedra?.ajustes ?? null,
      cursoDocente: e.catedra?.cursoDocente ?? null,
      cursoAlumno: e.catedra?.cursoAlumno ?? null,
    });
    // Lo que trae la cuenta ya lo registró el dispositivo que lo hizo.
    const historial = (useStore.getState().historial ?? []) as ResumenSesion[];
    useCuenta.setState({ pendiente: false, subidos: historial.map((r) => r.id).slice(0, 300) });
    ultimoSubido = JSON.stringify(instantanea());
  } finally {
    aplicando = false;
  }
}

function vaciarLocal() {
  aplicando = true;
  try {
    useStore.getState().reiniciar();
    useCatedra.setState({ ajustes: null, cursoDocente: null, cursoAlumno: null });
    useCuenta.setState({ duenoLocal: null, sincronizado: null, pendiente: false, subidos: [], inscriptos: [], dictados: [], conflicto: null });
    ultimoSubido = "";
  } finally {
    aplicando = false;
  }
}

/** Resumen para comparar dos progresos antes de elegir. */
export function resumenDe(app: Record<string, unknown>) {
  const perfil = app.perfil as { nombre?: string } | null | undefined;
  const historial = (app.historial as ResumenSesion[] | undefined) ?? [];
  return {
    nombre: perfil?.nombre ?? "",
    xp: Number(app.xp ?? 0),
    audiencias: historial.filter((h) => h.tipo !== "escena").length,
    ultima: historial[0]?.fecha ?? null,
  };
}

/* ---------------------------------------------------------------- guardar en la nube */

let temporizador: ReturnType<typeof setTimeout> | null = null;
/** Último guardado pedido: cada uno arranca cuando termina el anterior. */
let cola: Promise<boolean> = Promise.resolve(true);

function puedeGuardar(): string | null {
  const c = useCuenta.getState();
  if (!c.usuario || c.conflicto || c.duenoLocal !== c.usuario.id) return null;
  return c.usuario.id;
}

function marcarCambio() {
  if (aplicando) return;
  if (!useCuenta.getState().pendiente) useCuenta.setState({ pendiente: true });
  if (!puedeGuardar()) return;
  if (temporizador) clearTimeout(temporizador);
  temporizador = setTimeout(() => void guardarAhora(), 2500);
}

/** Guarda ya el progreso en la cuenta. Devuelve false si no se pudo. Los guardados van de a uno, en orden. */
export function guardarAhora(): Promise<boolean> {
  if (temporizador) clearTimeout(temporizador);
  temporizador = null;
  // Espera al anterior aunque haya fallado.
  cola = cola.then(guardar, guardar);
  return cola;
}

async function guardar(): Promise<boolean> {
  const sb = supabase();
  const uid = puedeGuardar();
  if (!sb || !uid) return false;
  if (!useStore.getState().perfil) return true; // todavía no hay nada que guardar

  const estado = instantanea();
  const texto = JSON.stringify(estado);
  if (texto !== ultimoSubido) {
    useCuenta.setState({ sync: "guardando" });
    const { data, error } = await sb.from("progresos").upsert({ usuario_id: uid, estado }, { onConflict: "usuario_id" }).select("actualizado").single();
    if (error || !data) {
      useCuenta.setState({ sync: "error" });
      return false;
    }
    ultimoSubido = texto;
    useCuenta.setState({ sincronizado: Date.parse(data.actualizado as string) });
  }
  // Si el progreso cambió mientras se subía, sigue pendiente y se vuelve a guardar.
  if (JSON.stringify(instantanea()) === texto) useCuenta.setState({ sync: "al-dia", pendiente: false });
  else marcarCambio();
  await subirResultados();
  return true;
}

async function subirResultados() {
  const sb = supabase();
  if (!sb || !puedeGuardar()) return;
  const { subidos } = useCuenta.getState();
  const nuevos = useStore
    .getState()
    .historial.filter((r) => !subidos.includes(r.id))
    .slice(0, 25);
  if (!nuevos.length) return;
  const curso = useCatedra.getState().cursoAlumno?.id ?? null;
  const filas = (cursoId: string | null) => nuevos.map((r) => ({ sesion_id: r.id, curso_id: cursoId, resumen: r }));
  let { error } = await sb.from("resultados").upsert(filas(curso), { onConflict: "estudiante_id,sesion_id", ignoreDuplicates: true });
  // Si ya no está inscripto en ese curso, se registra igual, sin curso.
  if (error && curso) ({ error } = await sb.from("resultados").upsert(filas(null), { onConflict: "estudiante_id,sesion_id", ignoreDuplicates: true }));
  if (!error) useCuenta.setState({ subidos: [...nuevos.map((r) => r.id), ...subidos].slice(0, 300) });
}

/* ---------------------------------------------------------------- entrar y traer */

async function leerNube(uid: string): Promise<{ estado: EstadoNube; t: number } | null | "error"> {
  const sb = supabase()!;
  const { data, error } = await sb.from("progresos").select("estado, actualizado").eq("usuario_id", uid).maybeSingle();
  if (error) return "error";
  if (!data) return null;
  return { estado: data.estado as EstadoNube, t: Date.parse(data.actualizado as string) };
}

async function alEntrar(uid: string) {
  useCuenta.setState({ sync: "guardando" });
  const nube = await leerNube(uid);
  if (nube === "error") {
    useCuenta.setState({ sync: "error" });
    return;
  }
  const c = useCuenta.getState();
  const localConDatos = useStore.getState().perfil !== null;

  if (c.duenoLocal === uid) {
    // Este navegador ya trabaja con esta cuenta: trae lo de otro dispositivo si es más nuevo.
    if (nube && nube.t > (c.sincronizado ?? 0) && !c.pendiente) {
      aplicar(nube.estado);
      useCuenta.setState({ sincronizado: nube.t });
    }
  } else if (c.duenoLocal === null && localConDatos) {
    if (nube) {
      useCuenta.setState({ conflicto: { servidor: nube.estado }, sync: "inactiva" });
      return;
    }
    useCuenta.setState({ duenoLocal: uid, pendiente: true });
  } else {
    // Navegador vacío, o con datos de otra cuenta: rige lo que tiene la cuenta.
    vaciarLocal();
    if (nube) aplicar(nube.estado);
    useCuenta.setState({ duenoLocal: uid, sincronizado: nube?.t ?? null });
  }

  await cargarCursos();
  await guardarAhora();
  if (useCuenta.getState().sync === "guardando") useCuenta.setState({ sync: "al-dia" });
}

/** Elige con qué progreso seguir cuando el navegador y la cuenta tienen datos distintos. */
export async function resolverConflicto(conservar: "cuenta" | "navegador") {
  const c = useCuenta.getState();
  if (!c.conflicto || !c.usuario) return;
  if (conservar === "cuenta") aplicar(c.conflicto.servidor);
  else ultimoSubido = "";
  useCuenta.setState({ conflicto: null, duenoLocal: c.usuario.id, pendiente: conservar === "navegador" });
  await cargarCursos();
  await guardarAhora();
}

let ultimaRevision = 0;

/** Al volver a la pestaña: trae cambios de otro dispositivo y las reglas nuevas del curso. */
async function revisar() {
  const uid = puedeGuardar();
  if (!uid || Date.now() - ultimaRevision < 30_000) return;
  ultimaRevision = Date.now();
  const c = useCuenta.getState();
  if (c.pendiente) {
    await guardarAhora();
  } else {
    const nube = await leerNube(uid);
    if (nube && nube !== "error" && nube.t > (c.sincronizado ?? 0)) {
      aplicar(nube.estado);
      useCuenta.setState({ sincronizado: nube.t });
    }
  }
  await cargarCursos();
}

/* ---------------------------------------------------------------- cursos */

const ms = (v: unknown) => (typeof v === "string" ? Date.parse(v) : null);

interface FilaCurso {
  id: string;
  nombre: string;
  codigo: string;
  ajustes: AjustesCatedra | null;
  publicado: string | null;
}

export async function cargarCursos() {
  const sb = supabase();
  const uid = useCuenta.getState().usuario?.id;
  if (!sb || !uid) return;
  const [ins, dic] = await Promise.all([
    sb.from("inscripciones").select("cursos(id, nombre, ajustes, publicado)").eq("estudiante_id", uid).order("creado"),
    sb.from("cursos").select("id, nombre, codigo, publicado").eq("docente_id", uid).order("creado"),
  ]);
  if (ins.error || dic.error) return;

  const inscriptos: CursoInscripto[] = (ins.data as unknown as { cursos: FilaCurso | null }[])
    .map((f) => f.cursos)
    .filter((c): c is FilaCurso => c !== null)
    .map((c) => ({ id: c.id, nombre: c.nombre, ajustes: c.ajustes, publicado: ms(c.publicado) }));
  const dictados: CursoDocente[] = (dic.data as FilaCurso[]).map((c) => ({ id: c.id, nombre: c.nombre, codigo: c.codigo, publicado: ms(c.publicado) }));
  useCuenta.setState({ inscriptos, dictados });

  const cat = useCatedra.getState();
  // Reglas del curso del estudiante: las últimas publicadas, o ninguna si ya no está inscripto.
  const actual = cat.cursoAlumno ? inscriptos.find((c) => c.id === cat.cursoAlumno!.id) : undefined;
  const cursoAlumno = actual ? { ...actual } : null;
  const cursoDocente = cat.cursoDocente ? (dictados.find((c) => c.id === cat.cursoDocente!.id) ?? null) : null;
  if (JSON.stringify(cursoAlumno) !== JSON.stringify(cat.cursoAlumno) || JSON.stringify(cursoDocente) !== JSON.stringify(cat.cursoDocente)) {
    useCatedra.setState({ cursoAlumno, cursoDocente });
  }
}

export async function inscribirse(codigo: string): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles.";
  const { data, error } = await sb.rpc("inscribirse", { p_codigo: codigo });
  if (error) return error.message || "No se pudo completar la inscripción.";
  await cargarCursos();
  const id = (data as { id: string }).id;
  elegirCurso(id);
  return null;
}

/** Con qué curso practica el estudiante (null: la base del simulador). */
export function elegirCurso(id: string | null) {
  const c = id ? useCuenta.getState().inscriptos.find((x) => x.id === id) : undefined;
  useCatedra.setState({ cursoAlumno: c ? { ...c } : null });
}

export async function salirDelCurso(id: string): Promise<string | null> {
  const sb = supabase();
  const uid = useCuenta.getState().usuario?.id;
  if (!sb || !uid) return "Hay que iniciar sesión.";
  const { error } = await sb.from("inscripciones").delete().eq("curso_id", id).eq("estudiante_id", uid);
  if (error) return "No se pudo salir del curso.";
  if (useCatedra.getState().cursoAlumno?.id === id) useCatedra.setState({ cursoAlumno: null });
  await cargarCursos();
  return null;
}

/** Abre un curso en la cuenta del docente y lo deja como destino de la cátedra. */
export async function abrirCurso(nombre: string): Promise<string | null> {
  const sb = supabase();
  if (!sb || !useCuenta.getState().usuario) return "Hay que iniciar sesión.";
  const { data, error } = await sb.from("cursos").insert({ nombre: nombre.trim().slice(0, 120) || "Mi curso" }).select("id, nombre, codigo, publicado").single();
  if (error || !data) return "No se pudo crear el curso.";
  const curso: CursoDocente = { id: data.id, nombre: data.nombre, codigo: data.codigo, publicado: null };
  useCatedra.setState((s) => ({ cursoDocente: curso, ajustes: s.ajustes ?? ajustesBase(curso.nombre) }));
  await cargarCursos();
  return null;
}

/** Publica el borrador de la cátedra en el curso: los inscriptos lo reciben al entrar o al volver a la app. */
export async function publicar(): Promise<string | null> {
  const sb = supabase();
  const { ajustes, cursoDocente } = useCatedra.getState();
  if (!sb || !ajustes || !cursoDocente) return "No hay curso para publicar.";
  const ahora = new Date().toISOString();
  const { error } = await sb
    .from("cursos")
    .update({ ajustes, publicado: ahora, nombre: ajustes.curso.trim().slice(0, 120) || cursoDocente.nombre })
    .eq("id", cursoDocente.id);
  if (error) return "No se pudo publicar. Revisá la conexión.";
  useCatedra.setState({ cursoDocente: { ...cursoDocente, nombre: ajustes.curso || cursoDocente.nombre, publicado: Date.parse(ahora) } });
  await cargarCursos();
  return null;
}

/** Pasa a editar otro curso propio: el borrador se reemplaza por lo publicado en ese curso. */
export async function editarCurso(id: string): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles.";
  const { data, error } = await sb.from("cursos").select("id, nombre, codigo, ajustes, publicado").eq("id", id).single();
  if (error || !data) return "No se pudo abrir ese curso.";
  const f = data as FilaCurso;
  useCatedra.setState({
    cursoDocente: { id: f.id, nombre: f.nombre, codigo: f.codigo, publicado: ms(f.publicado) },
    ajustes: f.ajustes ? { ...f.ajustes, curso: f.nombre } : ajustesBase(f.nombre),
  });
  return null;
}

export interface FilaEstudiante {
  id: string;
  nombre: string;
  email: string;
  inscripto: number;
  resultados: ResumenSesion[];
}

/** Fecha de la audiencia en ms; sin fecha válida, va al final. */
function fechaDe(r: ResumenSesion): number {
  const t = typeof r.fecha === "number" ? r.fecha : Date.parse(String(r.fecha));
  return Number.isFinite(t) ? t : 0;
}

/** Inscriptos de un curso propio con sus resultados en ese curso (lo más reciente primero). */
export async function estudiantesDe(cursoId: string): Promise<FilaEstudiante[] | string> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles.";
  const [ins, res] = await Promise.all([
    sb.from("inscripciones").select("estudiante_id, creado, perfiles(nombre, email)").eq("curso_id", cursoId).order("creado"),
    sb.from("resultados").select("estudiante_id, resumen").eq("curso_id", cursoId).order("creado", { ascending: false }).limit(2000),
  ]);
  if (ins.error || res.error) return "No se pudo cargar la lista. Revisá la conexión.";
  const porEstudiante = new Map<string, ResumenSesion[]>();
  for (const r of res.data as { estudiante_id: string; resumen: ResumenSesion }[]) {
    const lista = porEstudiante.get(r.estudiante_id) ?? [];
    lista.push(r.resumen);
    porEstudiante.set(r.estudiante_id, lista);
  }
  // `creado` es la hora de subida (un lote entero comparte la misma): lo más nuevo primero según la fecha de la audiencia.
  for (const lista of porEstudiante.values()) lista.sort((a, b) => fechaDe(b) - fechaDe(a));
  return (ins.data as unknown as { estudiante_id: string; creado: string; perfiles: { nombre: string; email: string | null } | null }[]).map((f) => ({
    id: f.estudiante_id,
    nombre: f.perfiles?.nombre || "Sin nombre",
    email: f.perfiles?.email ?? "",
    inscripto: Date.parse(f.creado),
    resultados: porEstudiante.get(f.estudiante_id) ?? [],
  }));
}

export async function darDeBaja(cursoId: string, estudianteId: string): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles.";
  const { error } = await sb.from("inscripciones").delete().eq("curso_id", cursoId).eq("estudiante_id", estudianteId);
  return error ? "No se pudo dar de baja." : null;
}

/* ---------------------------------------------------------------- sesión */

const MENSAJES: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  user_already_exists: "Ya hay una cuenta con ese correo. Entrá con tu contraseña.",
  email_exists: "Ya hay una cuenta con ese correo. Entrá con tu contraseña.",
  weak_password: "La contraseña es muy débil. Usá al menos 8 caracteres, con letras y números.",
  email_not_confirmed: "Falta confirmar el correo. Buscá el mensaje de confirmación en tu casilla.",
  email_address_invalid: "Ese correo no es válido.",
  email_address_not_authorized: "El servidor todavía no puede mandar correos a esa dirección. Avisale a tu docente.",
  over_email_send_rate_limit: "Se mandaron demasiados correos. Probá de nuevo en una hora.",
  over_request_rate_limit: "Demasiados intentos seguidos. Esperá unos minutos.",
  signup_disabled: "Por ahora no se pueden crear cuentas nuevas.",
  validation_failed: "Revisá el correo y la contraseña.",
};

function mensaje(e: AuthError): string {
  if (e.code && MENSAJES[e.code]) return MENSAJES[e.code];
  if (e.name === "AuthRetryableFetchError" || /fetch/i.test(e.message)) return "No hay conexión con el servidor de cuentas.";
  return e.message;
}

export async function entrar(email: string, contrasena: string): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Las cuentas no están disponibles.";
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: contrasena });
  return error ? mensaje(error) : null;
}

export async function crearCuenta(nombre: string, email: string, contrasena: string): Promise<{ error: string | null; confirmar: boolean }> {
  const sb = supabase();
  if (!sb) return { error: "Las cuentas no están disponibles.", confirmar: false };
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password: contrasena, options: { data: { nombre: nombre.trim().slice(0, 80) } } });
  if (error) return { error: mensaje(error), confirmar: false };
  return { error: null, confirmar: !data.session };
}

/** Cierra la sesión y borra los datos de este navegador; quedan guardados en la cuenta. */
export async function salir(forzar = false): Promise<string | null> {
  const sb = supabase();
  if (!sb) return null;
  if (useCuenta.getState().conflicto) {
    // Sin elegir todavía: el progreso de este navegador no es de la cuenta y se conserva.
    await sb.auth.signOut({ scope: "local" });
    useCuenta.setState({ conflicto: null });
    return null;
  }
  const ok = await guardarAhora();
  if (!ok && !forzar && useStore.getState().perfil) return "No se pudo guardar el último progreso. Revisá la conexión antes de salir.";
  await sb.auth.signOut({ scope: "local" });
  vaciarLocal();
  return null;
}

async function alCambiarSesion(sesion: Session | null) {
  const u = sesion?.user ?? null;
  const antes = useCuenta.getState().usuario;
  if (!u) {
    useCuenta.setState({ usuario: null, listo: true, sync: "inactiva", inscriptos: [], dictados: [], conflicto: null });
    return;
  }
  const nombre = typeof u.user_metadata?.nombre === "string" ? (u.user_metadata.nombre as string) : "";
  useCuenta.setState({ usuario: { id: u.id, email: u.email ?? "", nombre }, listo: true });
  if (antes?.id !== u.id) await alEntrar(u.id);
}

/** Arranca la cuenta: escucha la sesión y guarda los cambios. Devuelve la función que la detiene. */
export function iniciarCuenta(): () => void {
  const sb = supabase();
  if (!sb) {
    useCuenta.setState({ listo: true });
    return () => {};
  }
  const { data } = sb.auth.onAuthStateChange((_evento, sesion) => {
    // Supabase recomienda no llamarlo de nuevo dentro de este aviso: se difiere.
    setTimeout(() => void alCambiarSesion(sesion), 0);
  });
  const desApp = useStore.subscribe(marcarCambio);
  const desCat = useCatedra.subscribe(marcarCambio);
  const alCambiarVista = () => {
    if (document.visibilityState === "hidden") void guardarAhora();
    else void revisar();
  };
  document.addEventListener("visibilitychange", alCambiarVista);
  return () => {
    data.subscription.unsubscribe();
    desApp();
    desCat();
    document.removeEventListener("visibilitychange", alCambiarVista);
    useCuenta.setState({ usuario: null, listo: false });
  };
}
