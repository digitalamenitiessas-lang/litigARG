import { CASOS } from "./casos";
import { V, segun } from "./edicion";
import { DIMENSIONES_LISTA, PATRONES, hoy } from "./gamificacion";
import { RIVALES, type Rival } from "./npcs";
import type { Caso, Dimension, EstadisticasSesion, Fuero, PatronId, ResumenSesion } from "./types";

export type Habilidades = Record<Dimension, { valor: number; n: number }>;
export type Patrones = Partial<Record<PatronId, number>>;

export function habilidadesIniciales(nivel: "inicial" | "intermedio" | "avanzado" | "docente"): Habilidades {
  const base = nivel === "inicial" ? 25 : nivel === "intermedio" ? 40 : 55;
  return Object.fromEntries(DIMENSIONES_LISTA.map((d) => [d, { valor: base, n: 0 }])) as Habilidades;
}

/** Media móvil exponencial: las primeras observaciones pesan más. */
export function actualizarHabilidad(h: { valor: number; n: number }, nuevo: number, pesoBase = 0.3) {
  const alfa = h.n < 3 ? Math.max(pesoBase, 0.5) : pesoBase;
  return { valor: Math.round(h.valor * (1 - alfa) + nuevo * alfa), n: h.n + 1 };
}

/** Patrones observados de forma determinista a partir de las estadísticas de sala. */
export function patronesDeStats(s: EstadisticasSesion): PatronId[] {
  const p: PatronId[] = [];
  if (s.sugestivasEnDirecto >= 2) p.push("sugestivas_en_directo");
  if (s.objecionesPerdidas >= 2 && s.objecionesAcertadas === 0) p.push("no_objeta");
  if (s.objecionesErradas >= 2) p.push("objeciones_infundadas");
  if (s.abiertasEnContra >= 2) p.push("contra_abierto");
  if (s.compuestas >= 2) p.push("preguntas_compuestas");
  if (s.citasVerificadas === 0) p.push("no_cita_normas");
  if (s.citasFueraDeBase >= 2) p.push("citas_imprecisas");
  return p;
}

/** Los patrones observados suben; los no observados se desvanecen. */
export function actualizarPatrones(actual: Patrones, observados: PatronId[]): Patrones {
  const res: Patrones = { ...actual };
  const set = new Set(observados);
  for (const id of Object.keys(PATRONES) as PatronId[]) {
    const v = res[id] ?? 0;
    if (set.has(id)) res[id] = Math.min(10, v + 3);
    else if (v > 0) res[id] = Math.max(0, v - 1);
  }
  return res;
}

export function patronesActivos(p: Patrones, min = 2): PatronId[] {
  return (Object.entries(p) as [PatronId, number][])
    .filter(([, v]) => v >= min)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
}

export function dimensionMasDebil(h: Habilidades): Dimension {
  return DIMENSIONES_LISTA.reduce((min, d) => (h[d].valor < h[min].valor ? d : min), DIMENSIONES_LISTA[0]);
}

/* ---------------- Rivales: desbloqueo y emparejamiento ---------------- */

/** La escalera de rivales. Si la cátedra desactiva alguno, la escalera se arma con los que quedan. */
export function rivalesDesbloqueados(vencidos: string[], rivales: Rival[] = RIVALES): string[] {
  const ids: string[] = [];
  rivales.forEach((r, i) => {
    if (i < 2 || vencidos.includes(rivales[i - 1].id) || vencidos.includes(r.id)) ids.push(r.id);
  });
  return ids;
}

export function rivalRecomendado(elo: number, vencidos: string[], rivales: Rival[] = RIVALES): string {
  const desbloqueados = rivales.filter((r) => rivalesDesbloqueados(vencidos, rivales).includes(r.id));
  const candidato = [...desbloqueados].reverse().find((r) => r.elo <= elo + 150 && !vencidos.includes(r.id))
    ?? [...desbloqueados].reverse().find((r) => r.elo <= elo + 150)
    ?? desbloqueados[0];
  return candidato.id;
}

/* ---------------- Caso recomendado ---------------- */

export function casoRecomendado(
  h: Habilidades,
  historial: ResumenSesion[],
  fueros: Fuero[],
  extra: Caso[] = [],
  base: Caso[] = CASOS,
): { caso: Caso; motivo: string } {
  const debil = dimensionMasDebil(h);
  const pool = [...base, ...extra].filter((c) => !fueros.length || fueros.includes(c.fuero));
  const lista = pool.length ? pool : base.length ? base : CASOS;
  const jugados = new Map<string, number>();
  for (const s of historial) jugados.set(s.casoId, Math.max(jugados.get(s.casoId) ?? 0, s.puntaje));
  const sinDatos = Object.values(h).every((x) => x.n === 0);
  // Con poca experiencia, la dificultad pesa más que la dimensión a entrenar.
  const pesoDificultad = historial.length < 2 ? 8 : historial.length < 6 ? 3 : 1;
  const puntuar = (c: Caso) =>
    (sinDatos ? 0 : c.habilidades.includes(debil) ? 10 : 0) +
    (jugados.has(c.id) ? -6 + (100 - (jugados.get(c.id) ?? 0)) / 25 : 4) -
    c.dificultad * pesoDificultad;
  const caso = [...lista].sort((a, b) => puntuar(b) - puntuar(a))[0];
  if (sinDatos)
    return { caso, motivo: "Para tu primera audiencia: hechos concretos, testigos claros y una discusión acotada. Después de litigarla, las recomendaciones se ajustan a tu desempeño." };
  const motivos: Record<Dimension, string> = {
    teoria: "Tu teoría del caso es tu punto más flojo; este caso exige sostener una historia coherente.",
    directo: `Tu ${V.examenDirecto} necesita trabajo; acá vas a tener un testigo propio clave.`,
    contra: `Tu ${V.contraexamen} es tu punto más débil; este caso tiene un testigo con contradicciones para explotar.`,
    objeciones: "Tus objeciones están flojas; el rival de este caso suele cometer errores que podés objetar.",
    fundamentacion: "Necesitás afinar la fundamentación; este caso gira sobre normas concretas.",
    persuasion: "Tus alegatos pueden ser más persuasivos; este caso se define en el cierre.",
  };
  return { caso, motivo: motivos[debil] };
}

/* ---------------- Misiones del día ---------------- */

export interface Mision {
  id: string;
  texto: string;
  tipo: "drill" | "audiencia_fuero" | "victoria" | "objeciones" | "directo_limpio";
  meta: number;
  progreso: number;
  xp: number;
  param?: string;
  completada: boolean;
}

export function generarMisiones(h: Habilidades, historial: ResumenSesion[], fueros: Fuero[]): { fecha: string; items: Mision[] } {
  const debil = dimensionMasDebil(h);
  const conteo: Record<Fuero, number> = { laboral: 0, civil: 0, penal: 0 };
  for (const s of historial) conteo[s.fuero]++;
  const opciones = (fueros.length ? fueros : (["laboral", "civil", "penal"] as Fuero[]));
  const fueroMenos = [...opciones].sort((a, b) => conteo[a] - conteo[b])[0];
  const nombresFuero: Record<Fuero, string> = { laboral: "laboral", civil: "civil", penal: "penal" };

  const primera: Mision =
    debil === "objeciones"
      ? { id: "m1", texto: "Hacé una ronda de Objeción relámpago con 70% o más", tipo: "drill", param: "relampago", meta: 1, progreso: 0, xp: 40, completada: false }
      : debil === "fundamentacion"
        ? { id: "m1", texto: "Hacé una ronda de Norma exacta con 70% o más", tipo: "drill", param: "norma", meta: 1, progreso: 0, xp: 40, completada: false }
        : debil === "directo" || debil === "contra"
          ? { id: "m1", texto: "Hacé una ronda de Abierta o cerrada con 70% o más", tipo: "drill", param: "forma", meta: 1, progreso: 0, xp: 40, completada: false }
          : { id: "m1", texto: "Acertá tres objeciones en audiencias", tipo: "objeciones", meta: 3, progreso: 0, xp: 50, completada: false };

  return {
    fecha: hoy(),
    items: [
      primera,
      { id: "m2", texto: `Completá una audiencia ${segun("del fuero", "en materia")} ${nombresFuero[fueroMenos]}`, tipo: "audiencia_fuero", param: fueroMenos, meta: 1, progreso: 0, xp: 60, completada: false },
      historial.length < 2
        ? { id: "m3", texto: `Hacé un ${V.examenDirecto} sin preguntas sugestivas`, tipo: "directo_limpio", meta: 1, progreso: 0, xp: 50, completada: false }
        : { id: "m3", texto: "Ganá una audiencia", tipo: "victoria", meta: 1, progreso: 0, xp: 70, completada: false },
    ],
  };
}
