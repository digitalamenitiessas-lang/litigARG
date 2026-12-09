import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** Solo servidor. Credenciales: ANTHROPIC_API_KEY en .env.local. */

export const MODELO = process.env.LITIGARG_MODELO || "claude-opus-5-5";

export function iaDisponible(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let cliente: Anthropic | null = null;
const obtenerCliente = () => (cliente ??= new Anthropic());

export class ErrorIA extends Error {
  constructor(
    message: string,
    public estado = 502,
  ) {
    super(message);
  }
}

/** Los modelos con respaldo del lado del servidor ante rechazos. */
const conRespaldo = (m: string) => /^claude-(opus-5|sonnet-5-5|fable)/.test(m);

export async function generar<T extends z.ZodType>(opts: {
  schema: T;
  sistema: string;
  contexto: string;
  instruccion: string;
  esfuerzo: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<z.infer<T>> {
  try {
    const res = await obtenerCliente().beta.messages.parse({
      model: MODELO,
      max_tokens: opts.maxTokens ?? 8000,
      ...(conRespaldo(MODELO)
        ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
        : {}),
      system: [
        { type: "text", text: opts.sistema },
        { type: "text", text: opts.contexto, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: opts.instruccion }],
      output_config: { effort: opts.esfuerzo, format: betaZodOutputFormat(opts.schema) },
    });
    if (res.stop_reason === "refusal") throw new ErrorIA("El modelo declinó esta intervención.", 422);
    if (res.stop_reason === "max_tokens") throw new ErrorIA("La respuesta del modelo quedó incompleta.");
    if (!res.parsed_output) throw new ErrorIA("La respuesta del modelo no tuvo el formato esperado.");
    return res.parsed_output as z.infer<T>;
  } catch (err) {
    if (err instanceof ErrorIA) throw err;
    if (err instanceof Anthropic.AuthenticationError)
      throw new ErrorIA("La clave de Anthropic no es válida o no tiene permisos.", 401);
    if (err instanceof Anthropic.RateLimitError)
      throw new ErrorIA("Se alcanzó el límite de uso de la API. Probá de nuevo en un minuto.", 429);
    if (err instanceof Anthropic.BadRequestError)
      throw new ErrorIA(`La API rechazó la solicitud: ${err.message}`, 400);
    if (err instanceof Anthropic.APIError)
      throw new ErrorIA(`Error de la API (${err.status ?? "sin estado"}).`, 502);
    throw new ErrorIA("No se pudo contactar a la API de Anthropic.", 503);
  }
}

/** Texto en streaming (para alegatos largos): devuelve los fragmentos a medida que llegan. */
export async function* streamTexto(opts: {
  sistema: string;
  contexto: string;
  instruccion: string;
  esfuerzo: "low" | "medium" | "high";
  maxTokens?: number;
}): AsyncGenerator<string> {
  const stream = obtenerCliente().beta.messages.stream({
    model: MODELO,
    max_tokens: opts.maxTokens ?? 6000,
    ...(conRespaldo(MODELO) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    system: [
      { type: "text", text: opts.sistema },
      { type: "text", text: opts.contexto, cache_control: { type: "ephemeral" } },
    ],
    messages: [{ role: "user", content: opts.instruccion }],
    output_config: { effort: opts.esfuerzo },
  });
  for await (const ev of stream) {
    if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield ev.delta.text;
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") throw new ErrorIA("El modelo declinó esta intervención.", 422);
}
