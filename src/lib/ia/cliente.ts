import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { gastoAgotado, registrarGasto } from "./limite";

/**
 * Solo servidor. Credenciales en .env.local (o /etc/litigasv/app.env en la VPS):
 * - ANTHROPIC_API_KEY: la API de Anthropic directa.
 * - OPENROUTER_API_KEY: Claude a través de OpenRouter, que acepta la misma API de mensajes de Anthropic.
 * Si están las dos, se usa Anthropic directa.
 */
export const PROVEEDOR: "anthropic" | "openrouter" | null =
  process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? "anthropic" : process.env.OPENROUTER_API_KEY ? "openrouter" : null;

const MODELO_BASE = process.env.LITIGARG_MODELO || "claude-opus-5-5";

/** En OpenRouter los modelos llevan el prefijo del proveedor y la versión con punto: claude-opus-5-5 → anthropic/claude-opus-5.5. */
export const MODELO =
  PROVEEDOR === "openrouter" && !MODELO_BASE.includes("/")
    ? `anthropic/${MODELO_BASE.replace(/-(\d)-(\d)$/, "-$1.$2")}`
    : MODELO_BASE;

/** Para mostrar: "Claude Opus 5.5". */
export const NOMBRE_MODELO = MODELO_BASE.replace(/^.*\//, "")
  .replace(/-(\d)[-.](\d)$/, " $1.$2")
  .replace(/-(\d)$/, " $1")
  .split("-")
  .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
  .join(" ");

export function iaDisponible(): boolean {
  return PROVEEDOR !== null;
}

/**
 * Plazo total de una llamada, con reintentos y esperas. Por defecto el SDK espera hasta 10 min y reintenta 2 veces,
 * más que el maxDuration de las rutas: la función moría antes de responder con el motor demo. Cada ruta pasa un
 * plazo menor que su maxDuration y el corte llega por AbortSignal, que también interrumpe las esperas entre reintentos.
 */
const PLAZO_MS = 90_000;

let cliente: Anthropic | null = null;
const obtenerCliente = () =>
  (cliente ??=
    PROVEEDOR === "openrouter"
      ? new Anthropic({
          baseURL: "https://openrouter.ai/api",
          apiKey: null,
          authToken: process.env.OPENROUTER_API_KEY,
          // OpenRouter muestra el nombre de la app en su panel de uso.
          defaultHeaders: { "X-Title": "LitigARG" },
          timeout: PLAZO_MS,
          maxRetries: 1,
        })
      : new Anthropic({ timeout: PLAZO_MS, maxRetries: 1 }));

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

/** Los modelos con respaldo del lado del servidor ante rechazos. OpenRouter no acepta el parámetro fallbacks. */
const respaldo =
  PROVEEDOR === "anthropic" && /^claude-(opus-5|sonnet-5-5|fable)/.test(MODELO)
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};

/** Precio por millón de tokens (entrada, salida) para estimar el gasto con Anthropic directa; OpenRouter informa el costo. */
const PRECIOS: [RegExp, number, number][] = [
  [/haiku-5/, 0.1, 0.5],
  [/sonnet/, 2, 10],
  [/fable|mythos/, 8, 40],
  [/opus-5-5|opus-5\.5/, 4, 20],
  [/opus/, 5, 25],
];

type Uso = Anthropic.Beta.BetaUsage & { cost?: number };

/** Anota lo que costó la llamada (para el tope diario) y lo deja en el registro del servidor. */
function contabilizar(tarea: string, uso: Uso | undefined, ms: number) {
  if (!uso) return;
  const [, entrada, salida] = PRECIOS.find(([r]) => r.test(MODELO)) ?? [null, 5, 25];
  const leidos = uso.cache_read_input_tokens ?? 0;
  const escritos = uso.cache_creation_input_tokens ?? 0;
  const usd =
    typeof uso.cost === "number"
      ? uso.cost
      : (uso.input_tokens * entrada + escritos * entrada * 1.25 + leidos * entrada * 0.1 + uso.output_tokens * salida) / 1e6;
  registrarGasto(usd);
  console.info(
    `[ia] ${tarea}: ${uso.input_tokens} entrada + ${leidos} de caché + ${escritos} a caché, ${uso.output_tokens} salida, ${(ms / 1000).toFixed(1)} s, US$ ${usd.toFixed(4)}`,
  );
}

const TOPE = () => new ErrorIA("Se alcanzó el tope diario de uso de la IA.", 429);

export async function generar<T extends z.ZodType>(opts: {
  /** Para el registro de gasto: turno, evaluar, caso… */
  tarea?: string;
  schema: T;
  sistema: string;
  contexto: string;
  instruccion: string;
  esfuerzo: "low" | "medium" | "high";
  maxTokens?: number;
  plazoMs?: number;
  signal?: AbortSignal;
}): Promise<z.infer<T>> {
  if (gastoAgotado()) throw TOPE();
  const plazoMs = opts.plazoMs ?? PLAZO_MS;
  const plazo = AbortSignal.timeout(plazoMs);
  const inicio = Date.now();
  try {
    const res = await obtenerCliente().beta.messages.parse(
      {
        model: MODELO,
        max_tokens: opts.maxTokens ?? 8000,
        ...respaldo,
        system: [
          { type: "text", text: opts.sistema },
          { type: "text", text: opts.contexto, cache_control: { type: "ephemeral" } },
        ],
        messages: [{ role: "user", content: opts.instruccion }],
        output_config: { effort: opts.esfuerzo, format: betaZodOutputFormat(opts.schema) },
      },
      { timeout: plazoMs, signal: senal(plazo, opts.signal) },
    );
    contabilizar(opts.tarea ?? "ia", res.usage as Uso, Date.now() - inicio);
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
      throw new ErrorIA("La clave de la IA no es válida o no tiene permisos.", 401);
    if (err instanceof Anthropic.RateLimitError)
      throw new ErrorIA("Se alcanzó el límite de uso de la API. Probá de nuevo en un minuto.", 429);
    // OpenRouter responde 402 cuando la clave se quedó sin crédito.
    if (err instanceof Anthropic.APIError && err.status === 402) throw new ErrorIA("La clave de la IA se quedó sin crédito.", 402);
    if (err instanceof Anthropic.BadRequestError) {
      // El detalle queda en el servidor: puede describir el prompt o la configuración.
      console.error("[ia] La API rechazó la solicitud:", err.message);
      throw new ErrorIA("La API rechazó la solicitud.", 400);
    }
    if (err instanceof Anthropic.APIConnectionError) throw new ErrorIA("No se pudo contactar a la API de la IA.", 503);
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

/** Texto en streaming (alegatos largos, LitigIA): devuelve los fragmentos a medida que llegan. */
export async function* streamTexto(opts: {
  tarea?: string;
  sistema: string;
  contexto: string;
  /** Un solo pedido, o una conversación entera en `mensajes` (que manda si están los dos). */
  instruccion?: string;
  mensajes?: { role: "user" | "assistant"; content: string }[];
  esfuerzo: "low" | "medium" | "high";
  maxTokens?: number;
  plazoMs?: number;
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  if (gastoAgotado()) throw TOPE();
  const plazoMs = opts.plazoMs ?? PLAZO_MS;
  const inicio = Date.now();
  // El timeout del SDK solo cubre hasta las cabeceras; el plazo corta también el texto que sigue llegando.
  const stream = obtenerCliente().beta.messages.stream(
    {
      model: MODELO,
      max_tokens: opts.maxTokens ?? 6000,
      ...respaldo,
      system: [
        { type: "text", text: opts.sistema },
        { type: "text", text: opts.contexto, cache_control: { type: "ephemeral" } },
      ],
      messages: opts.mensajes ?? [{ role: "user", content: opts.instruccion ?? "" }],
      output_config: { effort: opts.esfuerzo },
    },
    { timeout: plazoMs, signal: senal(AbortSignal.timeout(plazoMs), opts.signal) },
  );
  for await (const ev of stream) {
    if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield ev.delta.text;
  }
  const final = await stream.finalMessage();
  contabilizar(opts.tarea ?? "texto", final.usage as Uso, Date.now() - inicio);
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
