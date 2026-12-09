import type { MetricasOrales } from "./types";

/** Tiempo asignado a cada alegato, en segundos (como en una audiencia real, el tribunal fija el tiempo). */
export const TIEMPO_ALEGATO = { apertura: 120, cierre: 180 } as const;

/** Ritmo oral de referencia para estimar cuánto duraría un alegato escrito. */
export const PPM_REFERENCIA = 140;

const MULETILLAS: { re: RegExp; etiqueta: string }[] = [
  { re: /(^|[\s,.;])e+h+(?=[\s,.;!?]|$)/gi, etiqueta: "eh" },
  { re: /(^|[\s,.;])e+m+(?=[\s,.;!?]|$)/gi, etiqueta: "em" },
  { re: /\bo sea\b/gi, etiqueta: "o sea" },
  { re: /\bdigamos\b/gi, etiqueta: "digamos" },
  { re: /\bviste\b/gi, etiqueta: "viste" },
  { re: /\bcomo que\b/gi, etiqueta: "como que" },
  { re: /\bbásicamente\b/gi, etiqueta: "básicamente" },
  { re: /\btipo(?=\s*,|\s+que\b|\s+como\b)/gi, etiqueta: "tipo" },
  // "este", "bueno" y "nada" solo cuentan como muletilla seguidos de coma o puntos suspensivos.
  { re: /\beste(?=\s*(,|\.\.\.|…))/gi, etiqueta: "este" },
  { re: /\bbueno(?=\s*(,|\.\.\.|…))/gi, etiqueta: "bueno" },
  { re: /\bnada(?=\s*(,|\.\.\.|…))/gi, etiqueta: "nada" },
];

export function contarPalabras(texto: string): number {
  return texto.trim() ? texto.trim().split(/\s+/).length : 0;
}

export function muletillas(texto: string): string[] {
  const encontradas: string[] = [];
  for (const m of MULETILLAS) {
    const n = (texto.match(m.re) ?? []).length;
    for (let i = 0; i < n; i++) encontradas.push(m.etiqueta);
  }
  return encontradas;
}

/** Segundos que llevaría decir el texto a ritmo de referencia. */
export function duracionEstimada(texto: string): number {
  return Math.round((contarPalabras(texto) / PPM_REFERENCIA) * 60);
}

export function medir(texto: string, limite: number, segundosHablados: number | null): MetricasOrales {
  const palabras = contarPalabras(texto);
  const dictado = segundosHablados !== null && segundosHablados > 3;
  const segundos = dictado ? Math.round(segundosHablados!) : duracionEstimada(texto);
  return {
    segundos,
    limite,
    ppm: dictado ? Math.round(palabras / (segundosHablados! / 60)) : null,
    muletillas: muletillas(texto),
    dictado,
  };
}

export function mmss(segundos: number): string {
  const s = Math.max(0, Math.round(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function resumenOral(m: MetricasOrales): string {
  const partes = [`${mmss(m.segundos)} de ${mmss(m.limite)}${m.dictado ? "" : " (estimado)"}`];
  if (m.ppm) partes.push(`${m.ppm} palabras por minuto`);
  partes.push(m.muletillas.length ? `${m.muletillas.length} ${m.muletillas.length === 1 ? "muletilla" : "muletillas"} (${[...new Set(m.muletillas)].join(", ")})` : "sin muletillas");
  return partes.join(" · ");
}
