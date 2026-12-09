import type { FormaPregunta } from "./analisis";
import { V } from "./edicion";
import type { Calidad, EstadoTestigo, MotivoObjecion, Testigo } from "./types";

/**
 * Valoración de cada intervención, estilo análisis de partidas de ajedrez:
 * brillante (!!), buena (!), imprecisa (?!), error (?). Se usa cuando el
 * motor de IA no la informa, y como base del motor de demostración.
 */

export const SIMBOLO: Record<Calidad, string> = { brillante: "!!", buena: "!", imprecisa: "?!", error: "?" };
export const NOMBRE_CALIDAD: Record<Calidad, string> = {
  brillante: "Brillante",
  buena: "Buena",
  imprecisa: "Imprecisa",
  error: "Error",
};

export function calidadPregunta(
  tipo: "directo" | "contra",
  forma: FormaPregunta,
  efecto: number,
  objetadaConExito: MotivoObjecion | null,
): { calidad: Calidad; porque: string } {
  if (objetadaConExito)
    return { calidad: "error", porque: `La contraparte la objetó con éxito: pregunta ${objetadaConExito}.` };
  if (tipo === "directo") {
    if (forma === "sugestiva") return { calidad: "error", porque: "Sugestiva en el directo: le resta valor a lo que dice tu propio testigo." };
    if (forma === "compuesta") return { calidad: "imprecisa", porque: "Compuesta: el testigo elige qué parte contestar." };
    if (forma === "cerrada") return { calidad: "imprecisa", porque: "Cerrada: fija un dato, pero en el directo conviene que el testigo relate." };
    if (efecto >= 6) return { calidad: "brillante", porque: "Abierta y dirigida a un hecho clave: el testigo aportó información valiosa." };
    return efecto >= 2
      ? { calidad: "buena", porque: "Abierta: dejaste que el testigo relate." }
      : { calidad: "imprecisa", porque: "Abierta, pero la respuesta aportó poco al hecho controvertido." };
  }
  if (forma === "abierta") return { calidad: "imprecisa", porque: `Abierta en ${V.contraexamen}: el testigo pudo explayarse y reforzar su versión.` };
  if (forma === "compuesta") return { calidad: "imprecisa", porque: "Compuesta: perdés control sobre qué responde." };
  if (efecto >= 5) return { calidad: "brillante", porque: "Cerrada y sobre una debilidad: el testigo tuvo que admitirla." };
  return efecto >= 1
    ? { calidad: "buena", porque: "Cerrada y corta: mantuviste el control del testigo." }
    : { calidad: "imprecisa", porque: "Cerrada, pero no apuntó a una debilidad del testigo." };
}

export function calidadAlegato(efecto: number, faltas: string[]): { calidad: Calidad; porque: string } {
  if (efecto >= 12) return { calidad: "brillante", porque: "Estructura completa, anclada en la prueba y con un pedido claro." };
  if (efecto >= 5) return { calidad: "buena", porque: faltas.length ? `Buen alegato; para mejorar: ${faltas[0]}.` : "Alegato claro y fundado." };
  if (efecto >= 0) return { calidad: "imprecisa", porque: faltas.length ? `Le faltó: ${faltas.slice(0, 2).join(" y ")}.` : "Alegato correcto pero poco persuasivo." };
  return { calidad: "error", porque: faltas.length ? `Le faltó: ${faltas.slice(0, 2).join(" y ")}.` : "El alegato no convenció al tribunal." };
}

/* ---------------- Estado emocional del testigo (presencia escénica) ---------------- */

/** El rasgo que aparece primero en la descripción de la actitud es el estado de partida. */
export function estadoInicial(t: Testigo): EstadoTestigo {
  const a = t.actitud.toLowerCase();
  const candidatos: [RegExp, EstadoTestigo][] = [
    [/hostil|agresiv|enojad/, "hostil"],
    [/defensiv/, "a la defensiva"],
    [/nervios|angusti/, "nervioso"],
    [/segur|firme|soberbi|profesional|colaborador/, "seguro"],
    [/tranquil|seren|clar|prolij|sincer/, "sereno"],
  ];
  let mejor: { pos: number; estado: EstadoTestigo } = { pos: Infinity, estado: "sereno" };
  for (const [re, estado] of candidatos) {
    const m = a.search(re);
    if (m >= 0 && m < mejor.pos) mejor = { pos: m, estado };
  }
  return mejor.estado;
}

/** Cómo cambia el estado después de una pregunta. */
export function estadoTras(actual: EstadoTestigo, tipo: "directo" | "contra", admitioDebilidad: boolean, hostil: boolean): EstadoTestigo {
  if (hostil) return "a la defensiva";
  if (admitioDebilidad) return actual === "a la defensiva" || actual === "hostil" ? actual : "incómodo";
  if (tipo === "directo" && (actual === "nervioso" || actual === "incómodo")) return "sereno";
  return actual;
}
