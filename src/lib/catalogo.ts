import { CASOS } from "./casos";
import { FALLOS, type Fallo } from "./jurisprudencia";
import { CUERPOS, NORMAS } from "./normas";
import { JUECES, RIVALES, type Juez, type Rival } from "./npcs";
import { TIEMPO_ALEGATO } from "./oratoria";
import { LIMITE_PREGUNTAS, MOTIVOS, PREGUNTAS_RIVAL } from "./procedimiento";
import type { Caso, Fuero, MotivoObjecion, Norma } from "./types";

/**
 * Catálogo de la cátedra.
 *
 * El sistema trae una base completa y se gestiona solo: los NPC se adaptan a cada
 * estudiante, el motor recomienda caso y rival, y la base normativa se verifica en
 * cada cita. La cátedra (docentes) no reescribe esa base: la ajusta. Los ajustes
 * guardan solo diferencias, así que una mejora de la base llega igual a todos los cursos.
 */

export type Exigencia = "formativa" | "estandar" | "exigente";

export interface AjusteMotivo {
  activo?: boolean;
  definicion?: string;
  enDirecto?: boolean;
  enContra?: boolean;
}
export interface AjusteRival {
  activo?: boolean;
  errores?: number;
  objeta?: number;
  aprende?: boolean;
}
export interface AjusteJuez {
  activo?: boolean;
  rigor?: number;
}
export interface CuerpoCatedra {
  sigla: string;
  nombre: string;
  ley: string;
}
export interface NormaCatedra extends Norma {
  /** Fueros en cuyos casos rige. */
  fueros: Fuero[];
}

export interface AjustesCatedra {
  version: 1;
  curso: string;
  actualizado: number;
  tecnicas: {
    motivos: Partial<Record<MotivoObjecion, AjusteMotivo>>;
    preguntas: { directo: number; contra: number };
    preguntasRival: { directo: number; contra: number };
    tiempoAlegato: { apertura: number; cierre: number };
  };
  dificultad: {
    rivales: Record<string, AjusteRival>;
    jueces: Record<string, AjusteJuez>;
    casosMin: 1 | 2 | 3;
    casosMax: 1 | 2 | 3;
    competencia: boolean;
    exigencia: Exigencia;
  };
  normativa: {
    cuerpos: CuerpoCatedra[];
    agregadas: NormaCatedra[];
    editadas: Record<string, { titulo?: string; sintesis?: string }>;
    ocultas: string[];
  };
  jurisprudencia: {
    agregados: Fallo[];
    editados: Record<string, Partial<Fallo>>;
    ocultos: string[];
  };
  casos: { ocultos: string[]; propios: Caso[] };
  indicaciones: { npc: string; evaluador: string };
}

export function ajustesBase(curso = "Mi curso"): AjustesCatedra {
  return {
    version: 1,
    curso,
    actualizado: Date.now(),
    tecnicas: {
      motivos: {},
      preguntas: { ...LIMITE_PREGUNTAS },
      preguntasRival: { ...PREGUNTAS_RIVAL },
      tiempoAlegato: { ...TIEMPO_ALEGATO },
    },
    dificultad: { rivales: {}, jueces: {}, casosMin: 1, casosMax: 3, competencia: true, exigencia: "estandar" },
    normativa: { cuerpos: [], agregadas: [], editadas: {}, ocultas: [] },
    jurisprudencia: { agregados: [], editados: {}, ocultos: [] },
    casos: { ocultos: [], propios: [] },
    indicaciones: { npc: "", evaluador: "" },
  };
}

/* ------------------------------------------------------------------ */

export interface MotivoEfectivo {
  id: MotivoObjecion;
  nombre: string;
  definicion: string;
  activo: boolean;
  enDirecto: boolean;
  enContra: boolean;
}

export interface Catalogo {
  ajustes: AjustesCatedra | null;
  cuerpos: Record<string, { nombre: string; ley: string }>;
  cuerposExtra: CuerpoCatedra[];
  normas: Norma[];
  normasPorId: Record<string, Norma>;
  fallos: Fallo[];
  fallosPorId: Record<string, Fallo>;
  motivos: Record<MotivoObjecion, MotivoEfectivo>;
  motivosActivos: MotivoObjecion[];
  rivales: Rival[];
  rivalesActivos: Rival[];
  jueces: Juez[];
  juecesActivos: Juez[];
  /** Casos que ve el estudiante (visibles y dentro del rango de dificultad). */
  casos: Caso[];
  limites: {
    preguntas: { directo: number; contra: number };
    preguntasRival: { directo: number; contra: number };
    tiempoAlegato: { apertura: number; cierre: number };
  };
  competencia: boolean;
  exigencia: Exigencia;
  indicaciones: { npc: string; evaluador: string };
}

const entre = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

let cache: { ajustes: AjustesCatedra | null; catalogo: Catalogo } | null = null;

export function construirCatalogo(ajustes: AjustesCatedra | null): Catalogo {
  if (cache && cache.ajustes === ajustes) return cache.catalogo;
  const a = ajustes;

  const cuerposExtra = a?.normativa.cuerpos ?? [];
  const cuerpos: Record<string, { nombre: string; ley: string }> = { ...CUERPOS };
  for (const c of cuerposExtra) cuerpos[c.sigla] = { nombre: c.nombre, ley: c.ley };

  const ocultas = new Set(a?.normativa.ocultas ?? []);
  const normas: Norma[] = [
    ...NORMAS.filter((n) => !ocultas.has(n.id)).map((n) => ({ ...n, ...(a?.normativa.editadas[n.id] ?? {}) })),
    ...(a?.normativa.agregadas ?? []).filter((n) => !ocultas.has(n.id)),
  ];
  const normasPorId = Object.fromEntries(normas.map((n) => [n.id, n]));

  const fallosOcultos = new Set(a?.jurisprudencia.ocultos ?? []);
  const fallos: Fallo[] = [
    ...FALLOS.map((f) => ({ ...f, ...(a?.jurisprudencia.editados[f.id] ?? {}) })),
    ...(a?.jurisprudencia.agregados ?? []),
  ].filter((f) => !fallosOcultos.has(f.id));
  const fallosPorId = Object.fromEntries(fallos.map((f) => [f.id, f]));

  const motivos = Object.fromEntries(
    (Object.keys(MOTIVOS) as MotivoObjecion[]).map((id) => {
      const m = a?.tecnicas.motivos[id] ?? {};
      return [
        id,
        {
          id,
          nombre: MOTIVOS[id].nombre,
          definicion: m.definicion?.trim() || MOTIVOS[id].definicion,
          activo: m.activo ?? true,
          enDirecto: m.enDirecto ?? true,
          enContra: m.enContra ?? id !== "sugestiva",
        },
      ];
    }),
  ) as Record<MotivoObjecion, MotivoEfectivo>;
  const motivosActivos = (Object.keys(motivos) as MotivoObjecion[]).filter((m) => motivos[m].activo);

  const rivales = RIVALES.map((r) => {
    const x = a?.dificultad.rivales[r.id] ?? {};
    return {
      ...r,
      errores: x.errores ?? r.errores,
      objeta: x.objeta ?? r.objeta,
      aprende: x.aprende ?? r.aprende,
    };
  });
  const rivalesActivos = rivales.filter((r) => a?.dificultad.rivales[r.id]?.activo ?? true);

  const jueces = JUECES.map((j) => ({ ...j, rigor: a?.dificultad.jueces[j.id]?.rigor ?? j.rigor }));
  const juecesActivos = jueces.filter((j) => a?.dificultad.jueces[j.id]?.activo ?? true);

  const min = a?.dificultad.casosMin ?? 1;
  const max = a?.dificultad.casosMax ?? 3;
  const casosOcultos = new Set(a?.casos.ocultos ?? []);
  const base = { normasPorId, agregadas: a?.normativa.agregadas ?? [], ocultas };
  const casos = [...CASOS, ...(a?.casos.propios ?? [])]
    .filter((c) => !casosOcultos.has(c.id) && c.dificultad >= min && c.dificultad <= max)
    .map((c) => normasEfectivas(c, base));

  const catalogo: Catalogo = {
    ajustes: a,
    cuerpos,
    cuerposExtra,
    normas,
    normasPorId,
    fallos,
    fallosPorId,
    motivos,
    motivosActivos: motivosActivos.length ? motivosActivos : (Object.keys(MOTIVOS) as MotivoObjecion[]),
    rivales,
    rivalesActivos: rivalesActivos.length ? rivalesActivos : rivales.slice(0, 1),
    jueces,
    juecesActivos: juecesActivos.length ? juecesActivos : jueces.slice(0, 1),
    casos,
    limites: {
      preguntas: {
        directo: entre(a?.tecnicas.preguntas.directo ?? LIMITE_PREGUNTAS.directo, 2, 15),
        contra: entre(a?.tecnicas.preguntas.contra ?? LIMITE_PREGUNTAS.contra, 2, 15),
      },
      preguntasRival: {
        directo: entre(a?.tecnicas.preguntasRival.directo ?? PREGUNTAS_RIVAL.directo, 1, 10),
        contra: entre(a?.tecnicas.preguntasRival.contra ?? PREGUNTAS_RIVAL.contra, 1, 10),
      },
      tiempoAlegato: {
        apertura: entre(a?.tecnicas.tiempoAlegato.apertura ?? TIEMPO_ALEGATO.apertura, 30, 900),
        cierre: entre(a?.tecnicas.tiempoAlegato.cierre ?? TIEMPO_ALEGATO.cierre, 30, 900),
      },
    },
    competencia: a?.dificultad.competencia ?? true,
    exigencia: a?.dificultad.exigencia ?? "estandar",
    indicaciones: a?.indicaciones ?? { npc: "", evaluador: "" },
  };
  cache = { ajustes, catalogo };
  return catalogo;
}

function normasEfectivas(
  caso: Caso,
  b: { normasPorId: Record<string, Norma>; agregadas: NormaCatedra[]; ocultas: Set<string> },
): Caso {
  const propias = caso.normas.filter((id) => !b.ocultas.has(id) && b.normasPorId[id]);
  const extra = b.agregadas.filter((n) => n.fueros.includes(caso.fuero) && !b.ocultas.has(n.id)).map((n) => n.id);
  const normas = [...new Set([...propias, ...extra])];
  return normas.length === caso.normas.length && normas.every((n, i) => n === caso.normas[i]) ? caso : { ...caso, normas };
}

/** Un caso por id, aunque la cátedra lo haya ocultado (para informes y audiencias en curso). */
export function casoDe(cat: Catalogo, id: string, extra: Caso[] = []): Caso | undefined {
  const c = [...CASOS, ...(cat.ajustes?.casos.propios ?? []), ...extra].find((x) => x.id === id);
  if (!c) return undefined;
  return normasEfectivas(c, {
    normasPorId: cat.normasPorId,
    agregadas: cat.ajustes?.normativa.agregadas ?? [],
    ocultas: new Set(cat.ajustes?.normativa.ocultas ?? []),
  });
}

export const rivalDe = (cat: Catalogo, id: string) => cat.rivales.find((r) => r.id === id) ?? cat.rivales[0];
export const juezDe = (cat: Catalogo, id: string) => cat.jueces.find((j) => j.id === id) ?? cat.jueces[0];

/** Fallos aplicables a un caso: asignados por la cátedra o vinculados a sus normas. */
export function fallosDelCaso(cat: Catalogo, caso: Caso): Fallo[] {
  return cat.fallos.filter(
    (f) => f.casos?.includes(caso.id) || (f.fueros.includes(caso.fuero) && f.normas.some((n) => caso.normas.includes(n))),
  );
}

/** Si un motivo procede según el tipo de examen, con las reglas de la cátedra. */
export function motivoProcede(cat: Catalogo, motivo: MotivoObjecion, tipo: "directo" | "contra"): boolean {
  const m = cat.motivos[motivo];
  return m.activo && (tipo === "directo" ? m.enDirecto : m.enContra);
}

/* ------------------------------------------------------------------ */
/* Lo que viaja al servidor en cada turno                               */
/* ------------------------------------------------------------------ */

export interface ContextoCatedra {
  curso?: string;
  rival?: { errores: number; objeta: number; aprende: boolean };
  juez?: { rigor: number };
  normas: Norma[];
  cuerpos: CuerpoCatedra[];
  fallos: Pick<Fallo, "id" | "nombreCorto" | "autos" | "tribunal" | "fecha" | "sumario">[];
  motivos?: Partial<Record<MotivoObjecion, { definicion: string; activo: boolean; enDirecto: boolean; enContra: boolean }>>;
  indicacionesNpc?: string;
  indicacionesEvaluador?: string;
  exigencia?: Exigencia;
}

export function contextoCatedra(cat: Catalogo, caso: Caso, rivalId: string, juezId: string): ContextoCatedra {
  const rival = rivalDe(cat, rivalId);
  const juez = juezDe(cat, juezId);
  const normas = caso.normas.map((id) => cat.normasPorId[id]).filter(Boolean);
  const usados = new Set(normas.map((n) => n.cuerpo));
  return {
    curso: cat.ajustes?.curso,
    rival: { errores: rival.errores, objeta: rival.objeta, aprende: rival.aprende },
    juez: { rigor: juez.rigor },
    normas,
    cuerpos: cat.cuerposExtra.filter((c) => usados.has(c.sigla)),
    fallos: fallosDelCaso(cat, caso).map(({ id, nombreCorto, autos, tribunal, fecha, sumario }) => ({ id, nombreCorto, autos, tribunal, fecha, sumario })),
    motivos: cat.ajustes
      ? Object.fromEntries(
          Object.values(cat.motivos).map((m) => [m.id, { definicion: m.definicion, activo: m.activo, enDirecto: m.enDirecto, enContra: m.enContra }]),
        )
      : undefined,
    indicacionesNpc: cat.indicaciones.npc.trim() || undefined,
    indicacionesEvaluador: cat.indicaciones.evaluador.trim() || undefined,
    exigencia: cat.exigencia,
  };
}

/** Del lado del servidor: el rival con los parámetros que fijó la cátedra. */
export function rivalConCatedra(rival: Rival, ctx?: ContextoCatedra): Rival {
  if (!ctx?.rival) return rival;
  return {
    ...rival,
    errores: entre(ctx.rival.errores, 0, 1),
    objeta: entre(ctx.rival.objeta, 0, 1),
    aprende: ctx.rival.aprende,
  };
}

export function juezConCatedra(juez: Juez, ctx?: ContextoCatedra): Juez {
  return ctx?.juez ? { ...juez, rigor: entre(ctx.juez.rigor, 0, 1) } : juez;
}
