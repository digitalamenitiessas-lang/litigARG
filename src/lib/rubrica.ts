import { V, mayuscula } from "./edicion";
import { DIMENSIONES, DIMENSIONES_LISTA } from "./gamificacion";
import type { Dimension } from "./types";

/**
 * Rúbrica analítica: qué significa cada puntaje, de 1 a 5, en cada dimensión. La misma
 * descripción ve el estudiante en su informe y en la guía, y recibe la IA al evaluar,
 * para que el número y la explicación digan lo mismo.
 */
export const NIVELES: Record<Dimension, [string, string, string, string, string]> = {
  teoria: [
    "No se reconoce una teoría del caso: hechos sueltos, sin relación con la prueba ni con el derecho.",
    "Presenta una versión de los hechos, aunque cambia en el camino o no se apoya en la prueba ofrecida.",
    "Teoría coherente, con proposiciones identificables; algunas quedan sin prueba o no se retoman en el cierre.",
    "Teoría sostenida de principio a fin: cada examen apunta a una proposición y el alegato final las retoma con su prueba.",
    "Teoría simple y creíble que ordena toda la actuación, acredita las proposiciones clave y anticipa la del rival.",
  ],
  directo: [
    "Predominan las preguntas sugestivas o cerradas: el testigo no relata.",
    "Usa algunas preguntas abiertas, pero las mezcla con sugestivas y el relato sale desordenado.",
    "Preguntas mayormente abiertas y el testigo relata, aunque falta acreditarlo o seguir un orden.",
    "Acredita al testigo y conduce un relato ordenado con preguntas abiertas y de seguimiento, sin sugestivas.",
    "Relato claro, ordenado y verosímil, con detalle concreto, que prueba las proposiciones propias sin recibir objeciones.",
  ],
  contra: [
    "Preguntas abiertas o que piden explicaciones: el testigo repite y refuerza su versión.",
    "Hace algunas preguntas cerradas, pero sin un objetivo claro, y a veces discute con el testigo.",
    "Preguntas cerradas y cortas en general; expone alguna debilidad, aunque por momentos pierde el control.",
    "Controla al testigo con una idea por pregunta y expone debilidades que sirven para el alegato final.",
    `${mayuscula(V.contraexamen)} breve y dirigido: obtiene las concesiones clave y se detiene a tiempo, sin la pregunta de más.`,
  ],
  objeciones: [
    "No objeta preguntas claramente indebidas, u objeta sin motivo.",
    "Objeta algunas preguntas indebidas, aunque tarde o con el motivo equivocado.",
    "Detecta las preguntas indebidas más evidentes, pero deja pasar otras.",
    "Objeta a tiempo y con el motivo correcto la mayoría de las preguntas indebidas.",
    "Objeta solo lo que importa, a tiempo, con el motivo exacto y sin interrumpir de más.",
  ],
  fundamentacion: [
    "No cita normas, o las cita de forma errónea.",
    "Cita normas, aunque genéricas y sin conectarlas con los hechos del caso.",
    "Cita normas pertinentes, pero las conecta solo en parte con los hechos probados.",
    "Cita con precisión y aplica cada norma a hechos acreditados en la audiencia.",
    "Subsume con precisión los hechos probados en las normas y precedentes pertinentes, y responde la tesis jurídica del rival.",
  ],
  persuasion: [
    "Exposición desordenada y sin un pedido concreto al tribunal.",
    "La exposición tiene estructura, aunque el mensaje se diluye y el pedido es vago.",
    "Exposición ordenada y comprensible, con pedido, pero con poco apoyo en la prueba.",
    "Alegatos claros, con estructura, prueba concreta y un pedido preciso, dentro del tiempo.",
    "Alegatos que se recuerdan: una idea central, la prueba citada con precisión, réplica al rival y pedido exacto, dentro del tiempo.",
  ],
};

/** Descripción del puntaje (1 a 5) en una dimensión. */
export const nivelDe = (d: Dimension, puntaje: number) => NIVELES[d][Math.min(5, Math.max(1, Math.round(puntaje))) - 1];

/** La rúbrica como texto, para el evaluador de la IA. */
export function rubricaParaPrompt(): string {
  return DIMENSIONES_LISTA.map(
    (d) => `- ${d} (${DIMENSIONES[d].nombre}): ${NIVELES[d].map((texto, i) => `${i + 1} = ${texto.charAt(0).toLowerCase()}${texto.slice(1).replace(/\.$/, "")}`).join("; ")}.`,
  ).join("\n");
}
