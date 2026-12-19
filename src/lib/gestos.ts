import { significativas } from "./analisis";
import { V, segun } from "./edicion";
import type { EstadoTestigo, Gesto, Testigo, TipoGesto } from "./types";

/**
 * Lenguaje no verbal del testigo. El testigo hace una seña antes de contestar cuando la pregunta toca un punto
 * sensible de su ficha (una debilidad) o cuando la respuesta le cuesta. Quien litiga aprende a leerla: en el
 * contraexamen es la señal para insistir; en el directo, el aviso de que la contraparte va a atacar por ahí.
 * Un testigo nervioso se mueve todo el tiempo: lo que cuenta es el cambio, no el nerviosismo de base.
 */

/** Raíz gruesa para comparar palabras conjugadas: «retiraba» y «retiró», «firma» y «firmó». */
const raiz = (w: string) => (w.length <= 5 ? w.slice(0, 4) : w.slice(0, 5));

/** Índice de la debilidad que toca la pregunta, o null. Hacen falta dos palabras en común, o la única que la define. */
export function debilidadTocada(pregunta: string, t: Pick<Testigo, "debilidades">): number | null {
  const P = new Set([...significativas(pregunta)].map(raiz));
  if (!P.size) return null;
  let mejor: { i: number; n: number } | null = null;
  t.debilidades.forEach((d, i) => {
    const D = [...significativas(d)];
    const comunes = D.filter((w) => P.has(raiz(w)));
    const alcanza = comunes.length >= 2 || (comunes.length === 1 && comunes[0].length >= 5 && D.length <= 3);
    if (alcanza && (!mejor || comunes.length > mejor.n)) mejor = { i, n: comunes.length };
  });
  return (mejor as { i: number; n: number } | null)?.i ?? null;
}

function semilla(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** «al Dr. Tomás Ibarra», «a la Dra. Inés Albarracín», «a Julieta Ferreyra». */
function aNombre(nombre: string): string {
  if (/^Dr\.\s/.test(nombre)) return `al ${nombre}`;
  if (/^Dra\.\s/.test(nombre)) return `a la ${nombre}`;
  return `a ${nombre}`;
}

const ACOTACION: Record<Exclude<TipoGesto, "mira_abogado">, string> = {
  cuello: "Se lleva la mano al cuello antes de responder.",
  desvia: "Desvía la mirada antes de responder.",
  duda: "Hace una pausa larga antes de responder.",
  acomoda: "Se acomoda en la silla antes de responder.",
  brazos: "Cruza los brazos antes de responder.",
};

/**
 * La seña que hace el testigo antes de contestar, si la hay.
 * - `examinaPropia`: quien pregunta es quien ofreció al testigo (examen directo).
 * - `abogado`: quien ofreció al testigo, para «Mira al Dr. … antes de responder»; null si es la persona usuaria.
 */
export function senaAntes(o: {
  testigo: Testigo;
  pregunta: string;
  tipo: "directo" | "contra";
  antes: EstadoTestigo;
  despues: EstadoTestigo;
  /** La respuesta reconoce una debilidad de la ficha (con IA, lo informa el modelo). */
  admite: boolean;
  abogado: string | null;
  clave: string;
}): Gesto | null {
  const empeora = (o.despues === "incómodo" || o.despues === "nervioso") && o.antes !== o.despues;
  const toca = o.admite || empeora || debilidadTocada(o.pregunta, o.testigo) !== null;
  if (!toca) return null;
  if (o.despues === "a la defensiva" || o.despues === "hostil") return { tipo: "brazos", texto: ACOTACION.brazos };
  // Buscar con la mirada a quien lo ofreció solo tiene sentido cuando pregunta la otra parte.
  const opciones: TipoGesto[] = o.tipo === "contra" ? ["cuello", "desvia", "mira_abogado", "acomoda", "duda"] : ["desvia", "acomoda", "duda", "cuello"];
  const tipo = opciones[semilla(o.clave) % opciones.length];
  if (tipo === "mira_abogado")
    return { tipo, texto: o.abogado ? `Mira ${aNombre(o.abogado)} antes de responder.` : segun("Te mira antes de responder.", "Mira a su abogado antes de responder.") };
  return { tipo, texto: ACOTACION[tipo] };
}

/** «se llevó la mano al cuello», para el mentor. */
const PASADO: Record<Exclude<TipoGesto, "mira_abogado">, string> = {
  cuello: "se llevó la mano al cuello",
  desvia: "desvió la mirada",
  duda: "hizo una pausa larga",
  acomoda: "se acomodó en la silla",
  brazos: "cruzó los brazos",
};

/**
 * Lo que el mentor explica la primera vez que un testigo hace una seña (solo en modo guiado).
 * `preguntaUsuario`: la pregunta la hizo la persona; si no, la contraparte.
 */
export function consejoGesto(g: Gesto, apellido: string, tipo: "directo" | "contra", preguntaUsuario: boolean, femenina: boolean): string {
  const accion = g.tipo === "mira_abogado" ? `buscó con la mirada a quien ${femenina ? "la" : "lo"} propuso` : PASADO[g.tipo];
  const hecho = `${apellido} ${accion} antes de responder`;
  if (preguntaUsuario && tipo === "contra")
    return segun(
      `Fijate: ${hecho}. Esas señas suelen aparecer cuando la pregunta toca un punto que incomoda. Insistí ahí con preguntas cerradas y cortas.`,
      `${hecho}. Esas señas suelen aparecer cuando la pregunta toca un punto que incomoda: conviene insistir ahí con preguntas cerradas y cortas.`,
    );
  if (preguntaUsuario)
    return segun(
      `Ojo: ${hecho}. La contraparte va a atacar ese punto; si podés, sacalo vos en el directo con su explicación, antes de que lo use en su contra.`,
      `${hecho}. La contraparte va a atacar ese punto: conviene sacarlo en el ${V.examenDirecto} con su explicación, antes de que lo use en contra.`,
    );
  if (tipo === "contra")
    return segun(
      `${hecho}: la contraparte encontró un punto sensible de tu testigo. Tomá nota para explicarlo en tu alegato final.`,
      `${hecho}: la contraparte encontró un punto sensible del testigo propio. Conviene explicarlo en el alegato final.`,
    );
  return segun(
    `Fijate: ${hecho}. Anotalo para tu ${V.contraexamen}: ahí puede haber algo.`,
    `${hecho}. Conviene anotarlo para el ${V.contraexamen}: ahí puede haber algo.`,
  );
}
