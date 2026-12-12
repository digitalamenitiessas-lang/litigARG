import { z } from "zod";
import { V } from "@/lib/edicion";
import type { Caso, Paso } from "@/lib/types";
import { ContextoSchema } from "./esquemas";
import { describirPasoPrompt } from "./prompts";

/** Pista de la IA en la sala: la próxima pregunta que convendría formular, con el porqué. */

export const PistaRequestSchema = ContextoSchema.extend({
  /** Preguntas que la persona preparó para este testigo y todavía no hizo. */
  plan: z.array(z.string().max(300)).max(8).optional(),
  /** Sus proposiciones fácticas y cómo están en el mapa ahora. */
  proposiciones: z
    .array(
      z.object({
        numero: z.number().int().min(1).max(40),
        texto: z.string().max(600),
        estado: z.enum(["pendiente", "acreditada", "fragil", "caida"]),
      }),
    )
    .max(30)
    .optional(),
  preguntasHechas: z.number().int().min(0).max(60).optional(),
  restantes: z.number().int().min(0).max(60).optional(),
});

export type PistaRequest = z.infer<typeof PistaRequestSchema>;

export const PistaSchema = z.object({
  pregunta: z.string().describe("La pregunta exacta para formular ahora, lista para decir en voz alta. Una sola idea."),
  porque: z.string().describe("En una o dos oraciones: qué busca esa pregunta y qué técnica aplica."),
  proposicion: z.number().nullable().describe("Número de la proposición fáctica a la que apunta, o null si no apunta a ninguna."),
});

const ESTADO = { pendiente: "pendiente", acreditada: "acreditada", fragil: "frágil", caida: "caída" } as const;

/**
 * Va como mensaje, con el mismo sistema y el mismo expediente que /api/turno. La caché del prompt no se comparte con
 * los turnos (el formato de salida también forma parte del prefijo), pero sí entre pistas seguidas.
 */
export function instruccionPista(caso: Caso, paso: Extract<Paso, { kind: "examen" }>, req: PistaRequest): string {
  const directo = paso.tipo === "directo";
  const plan = req.plan?.length ? `\nPreguntas que preparó y todavía no hizo:\n${req.plan.map((p) => `- ${p}`).join("\n")}` : "";
  const props = req.proposiciones?.length
    ? `\nSus proposiciones fácticas y su estado ahora:\n${req.proposiciones.map((p) => `${p.numero}. [${ESTADO[p.estado]}] ${p.texto}`).join("\n")}`
    : "";
  return `Esta vez no interpretás a ningún personaje: sos el mentor de la persona en formación y le soplás una pista para su próxima pregunta. Nadie más en la sala la ve.

Paso actual: ${describirPasoPrompt(caso, paso)}
Lleva ${req.preguntasHechas ?? 0} preguntas en este ${directo ? V.examenDirecto : V.contraexamen}${req.restantes != null ? ` y le quedan ${req.restantes}` : ""}.${plan}${props}

Proponé UNA pregunta para formular ahora:
- ${
    directo
      ? "Es su testigo: abierta, no sugestiva, una sola idea, que deje al testigo contar con sus palabras un hecho útil."
      : `Es ${V.contraexamen}: cerrada, corta, que solo admita sí o no, sin pedir explicaciones y sin preguntas cuya respuesta no conozca.`
  }
- Que avance lo que falta: una proposición pendiente o frágil que este testigo pueda acreditar${directo ? "" : " o un punto de su declaración que convenga fijar o desacreditar"}. No repitas lo que ya quedó dicho en el acta.
- Usá solo lo que la persona conoce: los hechos, la prueba documental, todo lo que saben sus propios testigos, las dos primeras entradas de "Sabe" de los testigos de la contraparte, las declaraciones previas, la relación de cada testigo con las partes, sus proposiciones y lo dicho en la audiencia. No ve la teoría de la contraparte ni las listas "No sabe" y "Debilidades" de las fichas: no las uses en la pregunta ni en el porqué, salvo que ya hayan surgido en el acta. No anticipes la respuesta del testigo.
- Que no sea objetable.
Si una pregunta preparada sirve, podés usarla tal cual o mejorarla.
porque: en una o dos oraciones, qué busca y por qué ahora.
proposicion: el número de la proposición a la que apunta, o null.`;
}
