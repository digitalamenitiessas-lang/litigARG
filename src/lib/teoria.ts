/**
 * Teoría del caso viva: las proposiciones fácticas de cada parte y lo que la audiencia les hace.
 *
 * Cada intervención que mueve una proposición deja "toques" en su entrada del acta
 * (se calculan una sola vez, cuando la intervención entra al acta). El estado del mapa
 * no se guarda aparte: se recalcula recorriendo el acta, así una recarga no lo altera.
 */
import { extraerCitas, formaPregunta, normalizar, similitud } from "./analisis";
import { V, mayuscula } from "./edicion";
import { construirPasos } from "./procedimiento";
import { PROPOSICIONES } from "./proposiciones";
import type { Caso, EntradaActa, EstadoProposicion, FuenteProp, Parte, Paso, Plan, Proposicion, RiesgoProp, Testigo, Toque } from "./types";

type Examen = Extract<Paso, { kind: "examen" }>;

/* ------------------------------------------------------------------ */
/* Proposiciones del caso                                               */
/* ------------------------------------------------------------------ */

export function proposicionesDe(caso: Caso, parte: Parte): Proposicion[] {
  return caso.proposiciones?.[parte] ?? PROPOSICIONES[caso.id]?.[parte] ?? derivadas(caso, parte);
}

/** Texto que se muestra: el que escribió la persona en la preparación, si lo hizo. */
export function textoDe(p: Proposicion, plan?: Plan): string {
  return plan?.proposiciones?.[p.id]?.trim() || p.texto;
}

const corto = (s: string, max = 70) => {
  const limpio = s.replace(/[.\s]+$/, "");
  return limpio.length <= max ? limpio : `${limpio.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

/**
 * Para casos sin teoría escrita (generados o de la cátedra): una proposición por hecho controvertido,
 * con los datos de la ficha y los documentos que más se le parecen.
 */
function derivadas(caso: Caso, parte: Parte): Proposicion[] {
  const otra: Parte = parte === "A" ? "B" : "A";
  const propios = caso.testigos.filter((x) => x.ofrecidoPor === parte);
  const ajenos = caso.testigos.filter((x) => x.ofrecidoPor === otra);
  const docs = caso.prueba.filter((d) => d.ofrecidaPor === parte || d.ofrecidaPor === "comun");
  const usados = new Set<string>();
  const mejor = <T,>(xs: T[], texto: (x: T) => string, base: string, umbral: number, max: number) =>
    xs
      .map((x) => ({ x, s: similitud(base, texto(x)) }))
      .filter((c) => c.s >= umbral && !usados.has(texto(c.x)))
      .sort((a, b) => b.s - a.s)
      .slice(0, max)
      .map((c) => {
        usados.add(texto(c.x));
        return c.x;
      });

  return caso.controvertidos.slice(0, 4).map((c, i) => {
    const fuentes: FuenteProp[] = [];
    const riesgos: RiesgoProp[] = [];
    const lineas = propios.flatMap((w) => w.sabe.map((s, k) => ({ w, s, k })));
    for (const l of mejor(lineas, (l) => l.s, c, 0.2, 2)) fuentes.push({ testigo: l.w.id, sabe: l.k, dato: corto(l.s) });
    if (!fuentes.length) {
      const libre = lineas.find((l) => !usados.has(l.s));
      if (libre) {
        usados.add(libre.s);
        fuentes.push({ testigo: libre.w.id, sabe: libre.k, dato: corto(libre.s) });
      }
    }
    const admisiones = ajenos.flatMap((w) => w.debilidades.map((s, k) => ({ w, s, k })));
    for (const l of mejor(admisiones, (l) => l.s, c, 0.2, 1)) fuentes.push({ testigo: l.w.id, debilidad: l.k, dato: corto(l.s) });
    for (const d of mejor(docs, (d) => `${d.titulo} ${d.contenido}`, c, 0.15, 1)) fuentes.push({ documento: d.id, dato: corto(d.titulo) });
    for (const w of new Set(fuentes.filter((f) => f.sabe !== undefined).map((f) => f.testigo))) {
      const testigo = propios.find((x) => x.id === w);
      testigo?.debilidades.slice(0, 2).forEach((d, k) => riesgos.push({ testigo: testigo.id, debilidad: k, dato: corto(d) }));
    }
    return { id: `${parte}${i + 1}`, texto: c, controvertido: i, fuentes, riesgos, normas: [] };
  });
}

/* ------------------------------------------------------------------ */
/* Toques: qué hace una respuesta o un alegato con las proposiciones    */
/* ------------------------------------------------------------------ */

// \b no reconoce letras acentuadas en JS: el final de palabra se marca a mano.
const FIN = "(?=[\\s,.;:!?…]|$)";
const AFIRMA = new RegExp(`^(bueno\\W+|eh\\W+)?(s[ií]|así es|correcto|exacto|es cierto|es verdad)${FIN}`, "i");
const NIEGA = new RegExp(`(^|\\s)(no (me consta|lo s[eé]|s[eé]|recuerdo|sabr[ií]a|lo vi|vi)|no estaba en condiciones)${FIN}`, "i");

export const apellido = (nombre: string) => nombre.trim().split(/\s+/).at(-1) ?? nombre;

/** Hechos de la ficha que dijo una respuesta: índices desde 0 en "sabe" y en "debilidades" del testigo. */
export interface Hechos {
  revela: number[];
  admite: number[];
}

/** La debilidad que el testigo admite con esta respuesta, si la hay (mismo criterio que el motor demo). */
function debilidadAdmitida(t: Testigo, pregunta: string, respuesta: string): number | null {
  const afirma = AFIRMA.test(respuesta.trim());
  let mejor: { k: number; s: number } | null = null;
  t.debilidades.forEach((d, k) => {
    const s = afirma ? Math.max(similitud(pregunta, d), similitud(respuesta, d)) : similitud(respuesta, d);
    const umbral = afirma ? 0.25 : 0.45;
    if (s >= umbral && (!mejor || s > mejor.s)) mejor = { k, s };
  });
  return (mejor as { k: number; s: number } | null)?.k ?? null;
}

/**
 * Sin IA, los hechos se deducen comparando palabras. La admisión de una debilidad no cuenta además como relato
 * a favor, y lo que el testigo niega no revela nada.
 */
function hechosPorSimilitud(caso: Caso, t: Testigo, paso: Examen, pregunta: string, respuesta: string): Hechos {
  const r = respuesta.trim();
  const niega = NIEGA.test(r) && r.length < 90;
  // "Sí, así es." no dice nada por sí sola: el contenido está en la pregunta.
  const texto = AFIRMA.test(r) && r.length < 80 ? `${pregunta} ${r}` : r;
  const admitida = paso.tipo === "contra" ? debilidadAdmitida(t, pregunta, r) : null;
  if (admitida !== null) return { revela: [], admite: [admitida] };
  if (niega) return { revela: [], admite: [] };
  const datos = (["A", "B"] as Parte[]).flatMap((parte) => proposicionesDe(caso, parte).flatMap((p) => p.fuentes.filter((f) => f.testigo === t.id && f.sabe !== undefined)));
  const revela = t.sabe
    .map((linea, k) => (Math.max(similitud(texto, linea), ...datos.filter((f) => f.sabe === k).map((f) => similitud(texto, f.dato))) >= 0.45 ? k : -1))
    .filter((k) => k >= 0);
  return { revela, admite: [] };
}

/**
 * Lo que una respuesta le hace a las proposiciones de ambas partes. Con IA, el modelo dice qué hechos de la ficha
 * afirmó o admitió el testigo (hechos); sin IA, se deducen por similitud.
 */
export function toquesRespuesta(caso: Caso, paso: Examen, pregunta: string, respuesta: string, hechos?: Hechos): Toque[] {
  const t = caso.testigos.find((x) => x.id === paso.testigoId);
  if (!t) return [];
  const h = hechos ?? hechosPorSimilitud(caso, t, paso, pregunta, respuesta);
  // En el directo, lo que se obtiene con una pregunta sugestiva lo dijo quien pregunta: no acredita.
  const sugerida = paso.tipo === "directo" && formaPregunta(pregunta) === "sugestiva";
  const quien = apellido(t.nombre);
  const toques: Toque[] = [];

  for (const parte of ["A", "B"] as Parte[]) {
    for (const p of proposicionesDe(caso, parte)) {
      p.fuentes.forEach((f, i) => {
        if (f.testigo !== t.id) return;
        if (f.sabe !== undefined && h.revela.includes(f.sabe) && !sugerida) toques.push({ parte, prop: p.id, efecto: "produce", fuente: i, nota: `${quien}: «${f.dato}»` });
        if (f.debilidad !== undefined && h.admite.includes(f.debilidad))
          toques.push({ parte, prop: p.id, efecto: "produce", fuente: i, nota: `${quien} admitió que ${f.dato}` });
      });
      p.riesgos.forEach((rg, i) => {
        if (rg.testigo === t.id && h.admite.includes(rg.debilidad))
          toques.push({ parte, prop: p.id, efecto: "impugna", riesgo: i, nota: `${quien} admitió que ${rg.dato}` });
      });
    }
  }
  return toques;
}

/** Toques de un alegato propio a partir de las proposiciones que trabajó (con IA, las que marcó el modelo). */
export function toquesDeAlegato(parte: Parte, ids: string[], momento: "apertura" | "cierre"): Toque[] {
  return ids.map((prop) => ({
    parte,
    prop,
    efecto: momento === "apertura" ? ("anuncia" as const) : ("alega" as const),
    nota: momento === "apertura" ? "La anunciaste en tu alegato de apertura." : "La argumentaste en el alegato final.",
  }));
}

/** Sin IA: proposiciones que la persona trabajó en su alegato, por similitud, normas citadas o documentos nombrados. */
export function toquesAlegato(caso: Caso, parte: Parte, texto: string, momento: "apertura" | "cierre", plan?: Plan): Toque[] {
  const citadas = new Set(extraerCitas(texto, caso.normas).map((c) => c.normaId).filter(Boolean));
  const plano = normalizar(texto);
  const ids = proposicionesDe(caso, parte)
    .filter((p) => {
      const propia = textoDe(p, plan);
      if (similitud(texto, propia) >= 0.5 || similitud(texto, p.texto) >= 0.5) return true;
      if (p.fuentes.some((f) => similitud(texto, f.dato) >= 0.6)) return true;
      if (p.normas.some((n) => citadas.has(n.id))) return true;
      return p.fuentes.some((f) => f.documento && plano.includes(normalizar(caso.prueba.find((d) => d.id === f.documento)?.titulo ?? "§")));
    })
    .map((p) => p.id);
  return toquesDeAlegato(parte, ids, momento);
}

/* ------------------------------------------------------------------ */
/* Estado del mapa                                                      */
/* ------------------------------------------------------------------ */

export type EstadoFuente = "pendiente" | "producida" | "impugnada";

export interface Momento {
  entradaId: string;
  texto: string;
  signo: 1 | -1 | 0;
  estado: EstadoProposicion;
}

export interface EstadoProp {
  p: Proposicion;
  numero: number;
  texto: string;
  fuentes: { f: FuenteProp; estado: EstadoFuente; nota?: string }[];
  impugnaciones: string[];
  contradicciones: string[];
  anunciada: boolean;
  alegada: boolean;
  fuerza: number;
  maximo: number;
  estado: EstadoProposicion;
  historia: Momento[];
}

const peso = (f: FuenteProp) => (f.documento ? 1 : 2);

function calcular(e: Omit<EstadoProp, "fuerza" | "maximo" | "estado">): Pick<EstadoProp, "fuerza" | "maximo" | "estado"> {
  const maximo = e.fuentes.reduce((a, x) => a + peso(x.f), 0);
  let fuerza = 0;
  for (const x of e.fuentes) {
    if (x.estado === "producida") fuerza += peso(x.f);
    else if (x.estado === "impugnada") fuerza += 1;
  }
  fuerza -= Math.max(0, e.impugnaciones.length - 1) + e.contradicciones.length;
  // Solo cae lo que se desacreditó: que la contraparte sostenga lo contrario deja la proposición discutida, no caída.
  const atacada = e.impugnaciones.length > 0;
  const testimonial = e.fuentes.some((x) => !x.f.documento && x.estado !== "pendiente") || atacada || e.contradicciones.length > 0;
  const umbral = Math.max(3, Math.ceil(maximo / 2));
  let estado: EstadoProposicion;
  if (e.p.enAlegato) estado = e.alegada ? (fuerza >= 1 ? "acreditada" : "fragil") : atacada && fuerza <= 0 ? "caida" : "pendiente";
  else if (!testimonial) estado = "pendiente";
  else if (fuerza <= 0) estado = atacada ? "caida" : "fragil";
  else if (fuerza >= umbral) estado = "acreditada";
  else estado = "fragil";
  return { fuerza, maximo, estado };
}

/**
 * Los toques de una entrada que no los tiene guardados (audiencias anteriores a la teoría del caso viva),
 * deducidos como los habría calculado la sala en su momento.
 */
function toquesDeducidos(caso: Caso, parte: Parte, acta: EntradaActa[], i: number, pasos: Paso[], plan?: Plan): Toque[] {
  const e = acta[i];
  const p = pasos[e.paso];
  if (e.tipo === "respuesta" && p?.kind === "examen") {
    const pregunta = acta
      .slice(0, i)
      .reverse()
      .find((x) => x.paso === e.paso && x.tipo === "pregunta");
    return toquesRespuesta(caso, p, pregunta?.texto ?? "", e.texto);
  }
  if (e.tipo === "alegato" && e.hablante === parte && p?.kind === "alegato") return toquesAlegato(caso, parte, e.texto, p.momento, plan);
  return [];
}

/** El mapa de la parte usuaria, tal como quedó después de cada intervención del acta. */
export function estadoTeoria(caso: Caso, parte: Parte, acta: EntradaActa[], plan?: Plan): EstadoProp[] {
  const otra: Parte = parte === "A" ? "B" : "A";
  const rivales = proposicionesDe(caso, otra);
  const estados = proposicionesDe(caso, parte).map((p, i) => {
    const base = {
      p,
      numero: i + 1,
      texto: textoDe(p, plan),
      fuentes: p.fuentes.map((f) => ({
        f,
        estado: (f.documento ? "producida" : "pendiente") as EstadoFuente,
        nota: f.documento ? "Incorporada al expediente" : undefined,
      })),
      impugnaciones: [] as string[],
      contradicciones: [] as string[],
      anunciada: false,
      alegada: false,
      historia: [] as Momento[],
    };
    return { ...base, ...calcular(base) };
  });
  const porId = new Map(estados.map((e) => [e.p.id, e]));

  let pasos: Paso[] | null = null;
  for (const [i, entrada] of acta.entries()) {
    const toques = entrada.toques ?? (entrada.tipo === "respuesta" || entrada.tipo === "alegato" ? toquesDeducidos(caso, parte, acta, i, (pasos ??= construirPasos(caso)), plan) : []);
    if (!toques.length) continue;
    const tocadas = new Map<string, { texto: string; signo: 1 | -1 | 0 }>();
    for (const t of toques) {
      if (t.parte === parte) {
        const e = porId.get(t.prop);
        if (!e) continue;
        if (t.efecto === "produce" && t.fuente !== undefined && e.fuentes[t.fuente]) {
          // Repetir lo que ya está en el acta no mueve la proposición.
          const fu = e.fuentes[t.fuente];
          if (fu.estado !== "pendiente") continue;
          fu.estado = "producida";
          fu.nota = t.nota;
          tocadas.set(e.p.id, { texto: t.nota, signo: 1 });
        } else if (t.efecto === "impugna") {
          if (e.impugnaciones.includes(t.nota)) continue;
          e.impugnaciones.push(t.nota);
          const testigo = t.riesgo !== undefined ? e.p.riesgos[t.riesgo]?.testigo : undefined;
          for (const fu of e.fuentes) if (testigo && fu.f.testigo === testigo && fu.f.sabe !== undefined && fu.estado === "producida") fu.estado = "impugnada";
          tocadas.set(e.p.id, { texto: t.nota, signo: -1 });
        } else if (t.efecto === "anuncia") {
          e.anunciada = true;
          if (!tocadas.has(e.p.id)) tocadas.set(e.p.id, { texto: t.nota, signo: 0 });
        } else if (t.efecto === "alega") {
          e.alegada = true;
          tocadas.set(e.p.id, { texto: t.nota, signo: 1 });
        }
      } else if (t.efecto === "produce" && t.fuente !== undefined) {
        // La contraparte acredita con un testigo lo contrario sobre el mismo hecho controvertido.
        const rp = rivales.find((x) => x.id === t.prop);
        const f = rp?.fuentes[t.fuente];
        if (!rp || !f || f.sabe === undefined || rp.controvertido === undefined) continue;
        for (const e of estados) {
          if (e.p.controvertido !== rp.controvertido) continue;
          const nota = `${t.nota.replace(/:.*$/, "")} declaró lo contrario: «${f.dato}»`;
          if (e.contradicciones.includes(nota)) continue;
          e.contradicciones.push(nota);
          tocadas.set(e.p.id, { texto: nota, signo: -1 });
        }
      }
    }
    for (const [id, m] of tocadas) {
      const e = porId.get(id)!;
      Object.assign(e, calcular(e));
      e.historia.push({ entradaId: entrada.id, texto: m.texto, signo: m.signo, estado: e.estado });
    }
  }
  return estados;
}

/* ------------------------------------------------------------------ */
/* Lecturas para la sala                                                */
/* ------------------------------------------------------------------ */

/** Cómo se nombra un movimiento: el estado al que llegó, leído contra el anterior y el signo del golpe. */
export function rotuloMovimiento(estado: EstadoProposicion, signo: 1 | -1 | 0, previo: EstadoProposicion): string {
  if (estado === "acreditada") return signo < 0 ? "Resiste el ataque" : previo !== "acreditada" ? "Se acreditó" : "Acreditada";
  if (estado === "fragil") return signo < 0 ? (previo === "acreditada" ? "Se debilitó" : "Discutida") : "Frágil";
  if (estado === "caida") return "Caída";
  return "Pendiente";
}

export const NOMBRE_ESTADO: Record<EstadoProposicion, string> = {
  pendiente: "sin prueba todavía",
  acreditada: "acreditada",
  fragil: "frágil",
  caida: "caída",
};

/** Etiquetas para la tarjeta de una respuesta: qué le hizo a tu teoría y a la del rival. */
export function chipsDe(caso: Caso, parte: Parte, toques: Toque[] = []): { texto: string; tono: "bien" | "mal" | "neutro" }[] {
  const propias = proposicionesDe(caso, parte);
  const otra: Parte = parte === "A" ? "B" : "A";
  const rivales = proposicionesDe(caso, otra);
  const num = (id: string) => propias.findIndex((p) => p.id === id) + 1;
  const chips: { texto: string; tono: "bien" | "mal" | "neutro" }[] = [];
  const vistos = new Set<string>();
  const sumar = (texto: string, tono: "bien" | "mal" | "neutro") => {
    if (vistos.has(texto)) return;
    vistos.add(texto);
    chips.push({ texto, tono });
  };
  for (const t of toques) {
    if (t.parte === parte) {
      if (t.efecto === "produce") sumar(`Respalda la proposición ${num(t.prop)}`, "bien");
      else if (t.efecto === "impugna") sumar(`Expone la proposición ${num(t.prop)}`, "mal");
      else if (t.efecto === "anuncia") sumar(`Anuncia la proposición ${num(t.prop)}`, "neutro");
      else if (t.efecto === "alega") sumar(`Argumenta la proposición ${num(t.prop)}`, "bien");
    } else {
      const rp = rivales.find((x) => x.id === t.prop);
      if (t.efecto === "impugna") sumar("Debilita la versión contraria", "bien");
      else if (t.efecto === "produce" && rp) {
        const afectada = propias.find((p) => p.controvertido !== undefined && p.controvertido === rp.controvertido);
        const f = rp.fuentes[t.fuente ?? -1];
        if (afectada && f?.sabe !== undefined) sumar(`Contradice la proposición ${num(afectada.id)}`, "mal");
        else sumar("Suma a la versión contraria", "mal");
      }
    }
  }
  return chips;
}

/** A qué proposición apunta una pregunta que se está escribiendo (para orientar sin corregir). */
export function apuntaA(caso: Caso, parte: Parte, paso: Examen, pregunta: string, plan?: Plan): EstadoProp | null {
  if (pregunta.trim().length < 12) return null;
  const t = caso.testigos.find((x) => x.id === paso.testigoId);
  if (!t) return null;
  let mejor: { p: Proposicion; s: number } | null = null;
  proposicionesDe(caso, parte).forEach((p) => {
    for (const f of p.fuentes) {
      if (f.testigo !== t.id) continue;
      const linea = f.sabe !== undefined ? t.sabe[f.sabe] : f.debilidad !== undefined ? t.debilidades[f.debilidad] : "";
      const s = Math.max(similitud(pregunta, linea ?? ""), similitud(pregunta, f.dato));
      if (s >= 0.3 && (!mejor || s > mejor.s)) mejor = { p, s };
    }
  });
  const m = mejor as { p: Proposicion; s: number } | null;
  if (!m) return null;
  const i = proposicionesDe(caso, parte).indexOf(m.p);
  return { p: m.p, numero: i + 1, texto: textoDe(m.p, plan) } as EstadoProp;
}

/** Pista para el examen en curso: qué falta sacarle a este testigo. Solo para el modo guiado. */
export function pistaDelExamen(caso: Caso, parte: Parte, paso: Examen, mapa: EstadoProp[]): { numero: number; texto: string } | null {
  if (paso.examinador !== parte) return null;
  const t = caso.testigos.find((x) => x.id === paso.testigoId);
  if (!t) return null;
  for (const e of mapa) {
    const falta = e.fuentes.find((x) => x.f.testigo === t.id && x.estado === "pendiente");
    if (!falta) continue;
    const quien = apellido(t.nombre);
    const texto =
      paso.tipo === "directo"
        ? `Todavía no surgió de ${quien} que ${falta.f.dato}. Es lo que necesita la proposición ${e.numero}.`
        : `Si ${quien} admite que ${falta.f.dato}, la proposición ${e.numero} gana respaldo. Preguntalo cerrado.`;
    return { numero: e.numero, texto };
  }
  return null;
}

export interface Objetivo {
  /** Proposiciones propias que gana este dato (vacío si solo debilita la versión contraria). */
  numeros: number[];
  /** Además (o solo) debilita una proposición de la contraparte. */
  contraria: boolean;
  dato: string;
  logrado: boolean;
}

/**
 * Lo que la persona necesita obtener del testigo que examina, y lo que ya consiguió: en el directo, los hechos
 * de su ficha que sostienen proposiciones propias; en el contraexamen o contrainterrogatorio, las debilidades que sostienen las propias
 * o debilitan las de la contraparte.
 */
export function objetivosDelExamen(caso: Caso, parte: Parte, paso: Examen, mapa: EstadoProp[], acta: EntradaActa[]): Objetivo[] {
  if (paso.examinador !== parte) return [];
  const t = caso.testigos.find((x) => x.id === paso.testigoId);
  if (!t) return [];
  const otra: Parte = parte === "A" ? "B" : "A";
  const porIndice = new Map<number, Objetivo>();
  const sumar = (k: number, dato: string, numero: number | null, logrado: boolean) => {
    const o = porIndice.get(k) ?? { numeros: [], contraria: false, dato, logrado: false };
    if (numero === null) o.contraria = true;
    else if (!o.numeros.includes(numero)) o.numeros.push(numero);
    o.logrado ||= logrado;
    porIndice.set(k, o);
  };
  for (const e of mapa)
    for (const x of e.fuentes) {
      if (x.f.testigo !== t.id) continue;
      const k = paso.tipo === "directo" ? x.f.sabe : x.f.debilidad;
      if (k !== undefined) sumar(k, x.f.dato, e.numero, x.estado !== "pendiente");
    }
  if (paso.tipo === "contra") {
    const impugnados = new Set(acta.flatMap((en) => en.toques ?? []).filter((q) => q.parte === otra && q.efecto === "impugna").map((q) => `${q.prop}:${q.riesgo}`));
    for (const p of proposicionesDe(caso, otra))
      p.riesgos.forEach((rg, i) => {
        if (rg.testigo === t.id) sumar(rg.debilidad, rg.dato, null, impugnados.has(`${p.id}:${i}`));
      });
  }
  return [...porIndice.entries()].sort(([a], [b]) => a - b).map(([, o]) => o);
}

/** Qué se viene en el próximo paso, leído desde la teoría del caso. */
export function loQueViene(caso: Caso, parte: Parte, pasos: Paso[], idx: number, mapa: EstadoProp[], nombreRival: string): string | null {
  const sig = pasos.slice(idx + 1).find((p) => p.kind === "examen" || p.kind === "alegato");
  if (!sig) return null;
  if (sig.kind === "alegato") {
    if (sig.parte !== parte) return sig.momento === "cierre" ? `Alegato final de ${nombreRival}: va a sostener su versión de los hechos controvertidos.` : null;
    if (sig.momento === "apertura") return "Tu alegato de apertura: anunciá cada proposición y con qué la vas a probar.";
    const flojas = mapa.filter((e) => e.estado !== "acreditada").map((e) => e.numero);
    return flojas.length
      ? `Tu alegato final: conectá la prueba con cada proposición. Cuidá ${flojas.length === 1 ? "la" : "las"} ${flojas.join(", ")}.`
      : "Tu alegato final: todas tus proposiciones están acreditadas. Conectá cada una con su prueba y su norma.";
  }
  const t = caso.testigos.find((x) => x.id === sig.testigoId);
  if (!t) return null;
  const quien = t.nombre;
  if (sig.examinador !== parte) {
    if (sig.tipo === "contra") {
      const expuestas = mapa.filter((e) => e.p.riesgos.some((r) => r.testigo === t.id));
      if (!expuestas.length) return `${mayuscula(V.contraexamen)} de ${nombreRival} a ${quien}: atento a las preguntas indebidas.`;
      const r = expuestas[0].p.riesgos.find((x) => x.testigo === t.id)!;
      return `${mayuscula(V.contraexamen)} de ${nombreRival} a ${quien}: va a atacar la proposición ${expuestas.map((e) => e.numero).join(" y la ")} (${r.dato}).`;
    }
    return `${nombreRival} interroga a ${quien}: lo que declare puede contradecir tu teoría. Objetá lo indebido.`;
  }
  const sirven = mapa.filter((e) => e.fuentes.some((x) => x.f.testigo === t.id && x.estado === "pendiente"));
  if (sig.tipo === "directo")
    return sirven.length ? `Tu ${V.examenDirecto} de ${quien}: de su relato depende la proposición ${sirven.map((e) => e.numero).join(" y la ")}.` : `Tu ${V.examenDirecto} de ${quien}.`;
  return sirven.length
    ? `Tu ${V.contraexamen} de ${quien}: sus debilidades sirven a la proposición ${sirven.map((e) => e.numero).join(" y la ")}.`
    : `Tu ${V.contraexamen} de ${quien}: preguntas cerradas sobre sus debilidades.`;
}

/** Resumen para el historial y la cátedra. */
/** Para el evaluador: cada proposición con su estado final, si se alegó y lo que la movió. */
export function teoriaParaEvaluar(caso: Caso, parte: Parte, acta: EntradaActa[], plan?: Plan) {
  return estadoTeoria(caso, parte, acta, plan).map((e) => ({
    numero: e.numero,
    texto: e.texto,
    estado: e.estado,
    alegada: e.alegada,
    movimientos: e.historia.map((m, i, h) => `${rotuloMovimiento(m.estado, m.signo, h[i - 1]?.estado ?? "pendiente")}: ${m.texto}`).slice(-8),
  }));
}

export function resumenTeoria(caso: Caso, parte: Parte, acta: EntradaActa[], plan?: Plan) {
  return estadoTeoria(caso, parte, acta, plan).map((e) => ({ numero: e.numero, texto: e.texto, estado: e.estado, alegada: e.alegada }));
}
