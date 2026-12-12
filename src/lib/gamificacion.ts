import type { Dimension, Fuero, PatronId, ResumenSesion } from "./types";
import { V, mayuscula, segun } from "./edicion";

/* ---------------- Niveles y rangos ---------------- */

export function xpParaNivel(nivel: number): number {
  return Math.round(120 * Math.pow(Math.max(0, nivel - 1), 1.6));
}

export function nivelDe(xp: number): { nivel: number; desde: number; hasta: number; progreso: number } {
  let nivel = 1;
  while (xp >= xpParaNivel(nivel + 1)) nivel++;
  const desde = xpParaNivel(nivel);
  const hasta = xpParaNivel(nivel + 1);
  return { nivel, desde, hasta, progreso: (xp - desde) / (hasta - desde) };
}

const RANGOS: [number, string][] = [
  [25, "Leyenda del foro"],
  [20, "Eminencia"],
  [15, "Referente del foro"],
  [11, "Litigante de trayectoria"],
  [8, "Litigante"],
  [5, "Litigante novel"],
  [3, "Pasante"],
  [1, "Estudiante"],
];

export function rangoDe(nivel: number): string {
  return RANGOS.find(([min]) => nivel >= min)?.[1] ?? "Estudiante";
}

/* ---------------- ELO ---------------- */

export function eloEsperado(propio: number, rival: number): number {
  return 1 / (1 + Math.pow(10, (rival - propio) / 400));
}

/** Resultado real mezcla el fallo (50%) y el desempeño evaluado (50%). */
export function actualizarElo(propio: number, rival: number, fallo: number, desempeno: number, k = 32): number {
  const real = 0.5 * fallo + 0.5 * desempeno;
  return Math.round(propio + k * (real - eloEsperado(propio, rival)));
}

/* ---------------- Dimensiones ---------------- */

export const DIMENSIONES: Record<Dimension, { nombre: string; corto: string; descripcion: string }> = {
  teoria: {
    nombre: "Teoría del caso",
    corto: "Teoría",
    descripcion: "Una historia coherente que une hechos, prueba y derecho, sostenida de principio a fin.",
  },
  directo: {
    nombre: mayuscula(V.examenDirecto),
    corto: "Directo",
    descripcion: "Preguntas abiertas que dejan al testigo relatar lo que sabe, sin sugerir respuestas.",
  },
  contra: {
    nombre: mayuscula(V.contraexamen),
    corto: "Contra",
    descripcion: "Preguntas cerradas y cortas que controlan al testigo y exponen sus debilidades.",
  },
  objeciones: {
    nombre: "Objeciones",
    corto: "Objeciones",
    descripcion: "Detectar a tiempo preguntas indebidas y fundar la objeción con el motivo correcto.",
  },
  fundamentacion: {
    nombre: "Fundamentación jurídica",
    corto: "Derecho",
    descripcion: "Citar las normas pertinentes con precisión y conectarlas con los hechos probados.",
  },
  persuasion: {
    nombre: "Persuasión y claridad",
    corto: "Persuasión",
    descripcion: "Alegatos ordenados, concretos y convincentes, con un pedido claro al tribunal.",
  },
};

export const DIMENSIONES_LISTA = Object.keys(DIMENSIONES) as Dimension[];

/* ---------------- Patrones que los rivales aprenden ---------------- */

export const PATRONES: Record<PatronId, { texto: string; instruccionRival: string; consejo: string; dimension: Dimension }> = {
  sugestivas_en_directo: {
    texto: `Hacés preguntas sugestivas en el ${V.examenDirecto}.`,
    instruccionRival: `Objetá con firmeza cada pregunta sugestiva que haga en ${V.examenDirecto}.`,
    consejo: "Empezá las preguntas del directo con qué, cómo, cuándo, dónde o 'describa'.",
    dimension: "directo",
  },
  no_objeta: {
    texto: "Dejás pasar preguntas indebidas sin objetar.",
    instruccionRival: `Arriesgá alguna pregunta sugestiva o capciosa en tu ${V.examenDirecto}: probablemente no te objete.`,
    consejo: "Practicá Objeción relámpago: entrená el reflejo de detectar sugestivas y capciosas.",
    dimension: "objeciones",
  },
  objeciones_infundadas: {
    texto: "Objetás sin fundamento suficiente.",
    instruccionRival: "Si objeta sin motivo, señalalo con calma al tribunal para erosionar su credibilidad.",
    consejo: "Antes de objetar, identificá el motivo exacto. Si dudás, no objetes.",
    dimension: "objeciones",
  },
  contra_abierto: {
    texto: `En el ${V.contraexamen} hacés preguntas abiertas y perdés el control del testigo.`,
    instruccionRival: `Preparale a tu testigo respuestas extensas: si en ${V.contraexamen} le preguntan abierto, que aproveche para reforzar su versión.`,
    consejo: `En ${V.contraexamen}, afirmá y pedí confirmación: '¿Usted estaba a diez metros, correcto?'.`,
    dimension: "contra",
  },
  preguntas_compuestas: {
    texto: "Formulás preguntas compuestas.",
    instruccionRival: "Objetá sus preguntas compuestas.",
    consejo: "Una idea por pregunta. Si aparece una 'y', probablemente son dos preguntas.",
    dimension: "directo",
  },
  alegato_sin_prueba: {
    texto: "Tus alegatos afirman hechos sin anclarlos en la prueba producida.",
    instruccionRival: "En tu alegato, marcá cada afirmación suya que no tenga respaldo en la prueba producida.",
    consejo: "Por cada hecho que afirmes, decí qué prueba lo acredita: testigo, documento o pericia.",
    dimension: "teoria",
  },
  no_cita_normas: {
    texto: "No fundás tus pedidos en normas concretas.",
    instruccionRival: "Contrastá tu alegato con citas normativas precisas para mostrar su falta de fundamento jurídico.",
    consejo: "Cerrá cada alegato con las normas que sostienen tu pedido (artículo y cuerpo legal).",
    dimension: "fundamentacion",
  },
  citas_imprecisas: {
    texto: "Citás normas que no corresponden o no existen en la base.",
    instruccionRival: "Si cita una norma de forma imprecisa, corregilo ante el tribunal.",
    consejo: "Revisá la pestaña Normas del expediente antes de citar.",
    dimension: "fundamentacion",
  },
  alegato_desordenado: {
    texto: "Tus alegatos carecen de estructura clara.",
    instruccionRival: "Contrastá su desorden con un alegato muy estructurado.",
    consejo: "Estructura: tema del caso, hechos, prueba, derecho y pedido concreto.",
    dimension: "persuasion",
  },
  pierde_control_testigo: {
    texto: "Perdés el control del testigo cuando se pone hostil.",
    instruccionRival: `Que tus testigos se extiendan y discutan cuando los ${V.contraexamina}.`,
    consejo: "Si el testigo se va por las ramas, repetí la pregunta cerrada sin discutir.",
    dimension: "contra",
  },
};

/* ---------------- Logros ---------------- */

export interface Logro {
  id: string;
  nombre: string;
  descripcion: string;
}

export const LOGROS: Logro[] = [
  { id: "juramento", nombre: "Juramento prestado", descripcion: "Completaste el tutorial de la sala." },
  { id: "primera_audiencia", nombre: "Primera audiencia", descripcion: "Completaste tu primera audiencia." },
  { id: "primera_victoria", nombre: "Primera victoria", descripcion: "Obtuviste un fallo favorable." },
  { id: "ojo_de_halcon", nombre: "Ojo de halcón", descripcion: "Tres objeciones acertadas en una misma audiencia." },
  { id: "examen_limpio", nombre: "Examen limpio", descripcion: `Un ${V.examenDirecto} de al menos tres preguntas sin sugestivas.` },
  { id: "cita_precisa", nombre: "Cita precisa", descripcion: "Diez citas normativas verificadas en total." },
  { id: "credibilidad_intacta", nombre: "Credibilidad intacta", descripcion: "Terminaste una audiencia con credibilidad de 85 o más." },
  { id: "matagigantes", nombre: "Matagigantes", descripcion: "Le ganaste a un rival con 200 puntos más que vos." },
  { id: "tres_fueros", nombre: `Tres ${V.fueros}`, descripcion: segun("Litigaste en los fueros laboral, civil y penal.", "Litigaste en materia laboral, civil y penal.") },
  { id: "constancia", nombre: "Constancia", descripcion: "Tres días seguidos de práctica." },
  { id: "disciplina", nombre: "Disciplina", descripcion: "Siete días seguidos de práctica." },
  { id: "reflejos", nombre: "Reflejos", descripcion: "80% o más en una ronda de Objeción relámpago." },
  { id: "invicto_vencido", nombre: "Fin del invicto", descripcion: segun("Le ganaste al Dr. Lascano.", "Le ganaste al Lic. Castaneda.") },
];

export const logroPorId = (id: string) => LOGROS.find((l) => l.id === id);

/* ---------------- Racha ---------------- */

const dia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function hoy(): string {
  return dia(new Date());
}

function ayer(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dia(d);
}

export function actualizarRacha(racha: { dias: number; ultima: string | null }): { dias: number; ultima: string } {
  const h = hoy();
  if (racha.ultima === h) return { dias: racha.dias, ultima: h };
  return { dias: racha.ultima === ayer() ? racha.dias + 1 : 1, ultima: h };
}

/** Días de racha que siguen en pie: si la última práctica no fue hoy ni ayer, la racha se cortó. */
export function rachaVigente(racha: { dias: number; ultima: string | null }): number {
  return racha.ultima === hoy() || racha.ultima === ayer() ? racha.dias : 0;
}

export function fuerosLitigados(historial: ResumenSesion[]): Set<Fuero> {
  return new Set(historial.map((h) => h.fuero));
}

/* ---------------- XP de eventos en sala ---------------- */

export const XP = {
  objecionAcertada: 20,
  objecionErrada: 0,
  citaVerificada: 5,
  preguntaAbiertaDirecto: 4,
  preguntaCerradaContra: 4,
  alegato: 15,
  audienciaCompleta: 100,
  victoria: 80,
  empate: 30,
} as const;
