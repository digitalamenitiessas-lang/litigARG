import { uid } from "./analisis";
import { FUEROS } from "./casos";
import { ES_SV, V, mayuscula, segun } from "./edicion";
import { juezPorId, rivalPorId } from "./npcs";
import { construirPasos, describirPaso, nombreParte } from "./procedimiento";
import type { Caso, Dimension, EntradaActa, Hablante, Medidores, Modo, Parte, Paso, Plan, Sesion } from "./types";

export function nuevaSesion(
  caso: Caso,
  parte: Parte,
  rivalId: string,
  juezId: string,
  modo: Modo,
  opciones: { escena?: number; plan?: Plan } = {},
): Sesion {
  return {
    tipo: opciones.escena !== undefined ? "escena" : "completa",
    escena: opciones.escena,
    plan: opciones.plan,
    registro: [],
    id: uid("s"),
    casoId: caso.id,
    parte,
    rivalId,
    juezId,
    modo,
    pasoIdx: 0,
    preguntasEnPaso: 0,
    acta: [],
    medidores: { conviccion: 0, credibilidad: 70, combo: 0, xp: 0 },
    stats: {
      objecionesAcertadas: 0,
      objecionesErradas: 0,
      objecionesPerdidas: 0,
      preguntasUsuario: 0,
      sugestivasEnDirecto: 0,
      abiertasEnContra: 0,
      compuestas: 0,
      objecionesRecibidasHaLugar: 0,
      citasVerificadas: 0,
      citasFueraDeBase: 0,
    },
    iniciada: Date.now(),
  };
}

export const otra = (p: Parte): Parte => (p === "A" ? "B" : "A");

/** Delta expresado "a favor de la parte usuaria" llevado a la escala A/B. */
export function aplicarEfecto(m: Medidores, parte: Parte, conviccion = 0, credibilidad = 0): Medidores {
  const signo = parte === "A" ? 1 : -1;
  return {
    ...m,
    conviccion: Math.max(-100, Math.min(100, Math.round(m.conviccion + signo * conviccion))),
    credibilidad: Math.max(0, Math.min(100, Math.round(m.credibilidad + credibilidad))),
  };
}

/** Convicción vista desde la parte usuaria: -100 (en contra) a 100 (a favor). */
export const conviccionPropia = (s: Sesion) => (s.parte === "A" ? s.medidores.conviccion : -s.medidores.conviccion);

export function entrada(
  paso: number,
  hablante: Hablante,
  nombre: string,
  texto: string,
  tipo: EntradaActa["tipo"],
  extra: Partial<EntradaActa> = {},
): EntradaActa {
  return { id: uid("e"), paso, hablante, nombre, texto, tipo, ...extra };
}

export function nombreHablante(caso: Caso, sesion: Sesion, parte: Parte, nombreUsuario: string): string {
  if (parte === sesion.parte) return nombreUsuario;
  return rivalPorId(sesion.rivalId).nombre;
}

/* ---------------- Textos fijos del tribunal ---------------- */

/** "Dra. Sofía Lemos" -> "la Dra. Sofía Lemos"; "Dr. ..." -> "el Dr. ...". En El Salvador también "Licda.", "Lic.", "Jueza" y "Juez". */
export function conArticulo(nombre: string): string {
  if (segun(/^Dra\./, /^(Dra\.|Licda\.|Jueza )/).test(nombre)) return `la ${nombre}`;
  if (segun(/^Dr\./, /^(Dr\.|Lic\.|Juez )/).test(nombre)) return `el ${nombre}`;
  return nombre;
}

export function textoApertura(caso: Caso, sesion: Sesion, nombreUsuario: string): string {
  const juez = juezPorId(sesion.juezId);
  const f = FUEROS[caso.fuero];
  const rival = rivalPorId(sesion.rivalId);
  // Hora real si cae en horario de tribunales; si no (una demo de noche), una hora hábil verosímil.
  const hora = new Date();
  const h = hora.getHours() >= 8 && hora.getHours() < 16 ? hora.getHours() : 9;
  const hh = `${String(h).padStart(2, "0")}:${String(hora.getMinutes()).padStart(2, "0")}`;
  const usuario = `la ${nombreParte(caso, sesion.parte).toLowerCase()}, a cargo de ${nombreUsuario}`;
  const contraparte = `la ${nombreParte(caso, otra(sesion.parte)).toLowerCase()}, a cargo ${conArticulo(rival.nombre).replace(/^el /, "del ").replace(/^(?!del )/, "de ")}`;
  const quienes = sesion.parte === "A" ? `${usuario}, y ${contraparte}` : `${contraparte}, y ${usuario}`;
  const articulo = ES_SV ? ("femenino" in f && f.femenino ? "a la" : "al") : caso.fuero === "penal" ? "al" : "a la";
  const inicio = `${articulo} ${f.audiencia.toLowerCase()}`;
  const base = `Siendo las ${hh} horas, se da inicio ${inicio} en ${segun("los autos", "el expediente")} ${caso.caratula}. Se encuentran presentes ${quienes}.`;
  if (juez.id === "villafane") return `${base} Les recuerdo a las partes que este tribunal no tolera digresiones. Comenzamos.`;
  if (juez.id === "cainzo") return `${base} Vamos a lo concreto: tienen la palabra para sus alegatos iniciales.`;
  return `${base} Antes de comenzar, les pido claridad y respeto por las reglas de litigación. Si algo no queda claro, lo vamos a ir resolviendo. Comenzamos con los alegatos iniciales.`;
}

export function textoLlamadoTestigo(caso: Caso, paso: Extract<Paso, { kind: "examen" }>): string {
  const t = caso.testigos.find((x) => x.id === paso.testigoId)!;
  const quien = `la ${nombreParte(caso, paso.examinador).toLowerCase()}`;
  if (paso.tipo === "contra")
    return `Le recuerdo a ${t.nombre} que sigue bajo juramento. Tiene la palabra ${quien} para el ${V.contraexamen}.`;
  return `Se llama a declarar a ${t.nombre}. ¿Jura o promete decir la verdad? — "Sí, lo juro." Tiene la palabra ${quien} para el ${V.examenDirecto}.`;
}

export function textoUltimaPalabra(caso: Caso): string {
  if (!ES_SV) {
    if (caso.id === "acosta-robo") return "Yo no fui, Señoría. Esa noche estaba volviendo del cumpleaños de un amigo. Nada más.";
    if (caso.id === "carrizo-lesiones") return "Lamento lo que pasó. Yo solo me quise defender. Nada más, Señoría.";
  } else {
    if (caso.id === "mejia-robo") return "Yo no fui, Su Señoría. Esa noche venía del cumpleaños de un amigo. Es todo.";
    if (caso.id === "cornejo-lesiones") return "Lamento lo que pasó. Yo solo me quise defender. Es todo lo que tengo que decir.";
  }
  return "No tengo nada más que agregar, Señoría.";
}

export function textoResolucionObjecion(juezId: string, haLugar: boolean, motivoCorrecto: boolean, explicacion: string): string {
  const juez = juezPorId(juezId);
  if (haLugar && !motivoCorrecto) return `Ha lugar, aunque por otro motivo: ${explicacion}`;
  if (juez.id === "villafane") return haLugar ? "Ha lugar. Reformule o continúe." : "No ha lugar. El testigo puede responder.";
  if (juez.id === "cainzo") return haLugar ? `Ha lugar. ${explicacion}` : "No ha lugar. Sigamos, que el tiempo corre.";
  return haLugar ? `Ha lugar. ${explicacion}` : `No ha lugar. ${explicacion} El testigo puede responder.`;
}

/* ---------------- Escenas: practicar una sola etapa ---------------- */

/** Pasos de la sesión: la audiencia completa o, en una escena, el paso elegido y su cierre. */
export function pasosDeSesion(caso: Caso, sesion: Pick<Sesion, "tipo" | "escena">): Paso[] {
  const todos = construirPasos(caso);
  if (sesion.tipo === "escena" && sesion.escena !== undefined && todos[sesion.escena]) {
    return [todos[sesion.escena], { kind: "veredicto" }];
  }
  return todos;
}

/** Índice del paso dentro de la audiencia completa (sirve para "repetir este momento"). */
export function pasoCompleto(sesion: Pick<Sesion, "tipo" | "escena">, pasoIdx: number): number {
  return sesion.tipo === "escena" && sesion.escena !== undefined ? sesion.escena : pasoIdx;
}

export interface OpcionEscena {
  idx: number;
  nombre: string;
  detalle: string;
  dimensiones: Dimension[];
}

/** Escenas practicables para una parte: sus intervenciones y los exámenes del rival (para objetar). */
export function escenasDisponibles(caso: Caso, parte: Parte): OpcionEscena[] {
  return construirPasos(caso)
    .map((p, idx) => ({ p, idx }))
    .filter(({ p }) => p.kind === "alegato" ? p.parte === parte : p.kind === "examen")
    .map(({ p, idx }) => ({ idx, nombre: nombreEscena(caso, p, parte), detalle: detalleEscena(p, parte), dimensiones: dimensionesDePaso(p, parte) }));
}

export function nombreEscena(caso: Caso, p: Paso, parte: Parte): string {
  if (p.kind === "alegato") return p.momento === "apertura" ? "Tu alegato de apertura" : "Tu alegato final";
  if (p.kind === "examen") {
    const t = caso.testigos.find((x) => x.id === p.testigoId);
    if (p.examinador === parte) return `${mayuscula(p.tipo === "directo" ? V.examenDirecto : V.contraexamen)} de ${t?.nombre}`;
    return `Objetar el ${p.tipo === "directo" ? V.examenDirecto : V.contraexamen} de ${t?.nombre}`;
  }
  return describirPaso(caso, p);
}

function detalleEscena(p: Paso, parte: Parte): string {
  if (p.kind === "alegato") return p.momento === "apertura" ? "Presentá tu teoría del caso en dos minutos." : "Cerrá con la prueba del expediente y un pedido concreto.";
  if (p.kind === "examen" && p.examinador === parte)
    return p.tipo === "directo" ? "Preguntas abiertas para que tu testigo relate." : "Preguntas cerradas sobre las debilidades del testigo.";
  return "La contraparte pregunta; vos detectás y objetás lo indebido.";
}

export function dimensionesDePaso(p: Paso, parte: Parte): Dimension[] {
  if (p.kind === "alegato") return p.momento === "apertura" ? ["teoria", "persuasion"] : ["teoria", "fundamentacion", "persuasion"];
  if (p.kind === "examen") return p.examinador === parte ? [p.tipo === "directo" ? "directo" : "contra"] : ["objeciones"];
  return [];
}
