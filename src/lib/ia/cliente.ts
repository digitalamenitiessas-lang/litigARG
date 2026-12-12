import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** Solo servidor. Credenciales: ANTHROPIC_API_KEY en .env.local. */

export const MODELO = process.env.LITIGARG_MODELO || "claude-opus-5-5";

export function iaDisponible(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

/**
 * Plazo total de una llamada, con reintentos y esperas. Por defecto el SDK espera hasta 10 min y reintenta 2 veces,
 * más que el maxDuration de las rutas: la función moría antes de responder con el motor demo. Cada ruta pasa un
 * plazo menor que su maxDuration y el corte llega por AbortSignal, que también interrumpe las esperas entre reintentos.
 */
const PLAZO_MS = 90_000;

let cliente: Anthropic | null = null;
const obtenerCliente = () => (cliente ??= new Anthropic({ timeout: PLAZO_MS, maxRetries: 1 }));

/** Corta la llamada al vencer el plazo o si la persona cierra la conexión (request.signal de la ruta). */
const senal = (plazo: AbortSignal, externa?: AbortSignal) => (externa ? AbortSignal.any([externa, plazo]) : plazo);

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
  plazoMs?: number;
  signal?: AbortSignal;
}): Promise<z.infer<T>> {
  const plazoMs = opts.plazoMs ?? PLAZO_MS;
  const plazo = AbortSignal.timeout(plazoMs);
  try {
    const res = await obtenerCliente().beta.messages.parse(
      {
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
      },
      { timeout: plazoMs, signal: senal(plazo, opts.signal) },
    );
    if (res.stop_reason === "refusal") throw new ErrorIA("El modelo declinó esta intervención.", 422);
    if (res.stop_reason === "max_tokens") throw new ErrorIA("La respuesta del modelo quedó incompleta.");
    if (!res.parsed_output) throw new ErrorIA("La respuesta del modelo no tuvo el formato esperado.");
    return res.parsed_output as z.infer<T>;
  } catch (err) {
    if (err instanceof ErrorIA) throw err;
    if (opts.signal?.aborted) throw new ErrorIA("La solicitud se canceló.", 499);
    if (plazo.aborted || err instanceof Anthropic.APIConnectionTimeoutError)
      throw new ErrorIA("La IA tardó demasiado en responder.", 504);
    if (err instanceof Anthropic.AuthenticationError)
      throw new ErrorIA("La clave de Anthropic no es válida o no tiene permisos.", 401);
    if (err instanceof Anthropic.RateLimitError)
      throw new ErrorIA("Se alcanzó el límite de uso de la API. Probá de nuevo en un minuto.", 429);
    if (err instanceof Anthropic.BadRequestError) {
      // El detalle queda en el servidor: puede describir el prompt o la configuración.
      console.error("[ia] La API rechazó la solicitud:", err.message);
      throw new ErrorIA("La API rechazó la solicitud.", 400);
    }
    if (err instanceof Anthropic.APIConnectionError) throw new ErrorIA("No se pudo contactar a la API de Anthropic.", 503);
    if (err instanceof Anthropic.APIError) throw new ErrorIA(`Error de la API (${err.status ?? "sin estado"}).`, 502);
    // parse() lanza un AnthropicError que no es APIError si la salida estructurada no valida (por ejemplo, truncada).
    if (err instanceof Anthropic.AnthropicError) {
      console.error("[ia] Salida estructurada inválida:", err.message);
      throw new ErrorIA("La respuesta del modelo quedó incompleta o no tuvo el formato esperado.", 502);
    }
    console.error("[ia] Error inesperado:", err);
    throw new ErrorIA("Error inesperado al consultar la IA.", 502);
  }
}

/** Texto en streaming (para alegatos largos): devuelve los fragmentos a medida que llegan. */
export async function* streamTexto(opts: {
  sistema: string;
  contexto: string;
  instruccion: string;
  esfuerzo: "low" | "medium" | "high";
  maxTokens?: number;
  plazoMs?: number;
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  const plazoMs = opts.plazoMs ?? PLAZO_MS;
  // El timeout del SDK solo cubre hasta las cabeceras; el plazo corta también el texto que sigue llegando.
  const stream = obtenerCliente().beta.messages.stream(
    {
      model: MODELO,
      max_tokens: opts.maxTokens ?? 6000,
      ...(conRespaldo(MODELO) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      system: [
        { type: "text", text: opts.sistema },
        { type: "text", text: opts.contexto, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: opts.instruccion }],
      output_config: { effort: opts.esfuerzo },
    },
    { timeout: plazoMs, signal: senal(AbortSignal.timeout(plazoMs), opts.signal) },
  );
  for await (const ev of stream) {
    if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield ev.delta.text;
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") throw new ErrorIA("El modelo declinó esta intervención.", 422);
}

/**
 * Lee el cuerpo JSON de una ruta con un tope de bytes: lo que lo excede se rechaza con 413 sin terminar de leerlo
 * ni parsearlo. Se cuenta lo leído porque content-length puede faltar (transferencia por partes).
 */
export async function leerJson(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; cuerpo: unknown } | { ok: false; respuesta: Response }> {
  const grande = () => ({ ok: false as const, respuesta: Response.json({ error: "La solicitud es demasiado grande." }, { status: 413 }) });
  const invalido = () => ({ ok: false as const, respuesta: Response.json({ error: "Cuerpo de la solicitud inválido." }, { status: 400 }) });
  if (Number(request.headers.get("content-length")) > maxBytes) return grande();
  if (!request.body) return invalido();
  try {
    const lector = request.body.getReader();
    const decoder = new TextDecoder();
    let texto = "";
    let bytes = 0;
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await lector.cancel().catch(() => {});
        return grande();
      }
      texto += decoder.decode(value, { stream: true });
    }
    return { ok: true, cuerpo: JSON.parse(texto + decoder.decode()) };
  } catch {
    return invalido();
  }
}
