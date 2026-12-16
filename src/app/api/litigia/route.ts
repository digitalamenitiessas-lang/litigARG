import { ErrorIA, iaDisponible, leerJson, streamTexto } from "@/lib/ia/cliente";
import { cupoIA } from "@/lib/ia/limite";
import { LitigIARequestSchema, SISTEMA_LITIGIA, contextoLitigIA, mensajesLitigIA } from "@/lib/litigia/prompt";

export const maxDuration = 60;

const PLAZO_MS = (maxDuration - 15) * 1000;
/** La conversación (hasta 24 mensajes) y lo que se ve en pantalla, con el acta reciente. */
const MAX_CUERPO = 256 * 1024;

/**
 * LitigIA con IA: la respuesta llega en texto plano, a medida que se escribe. Sin IA, o si falla antes de empezar,
 * responde con un error y el panel contesta con el motor local.
 */
export async function POST(request: Request) {
  const leido = await leerJson(request, MAX_CUERPO);
  if (!leido.ok) return leido.respuesta;
  const parsed = LitigIARequestSchema.safeParse(leido.cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  if (!iaDisponible()) return Response.json({ error: "La IA no está configurada en el servidor." }, { status: 503 });
  const cupo = cupoIA(request, "litigia");
  if (!cupo.ok) return Response.json({ error: cupo.motivo }, { status: 429 });

  const encoder = new TextEncoder();
  let iterador: AsyncGenerator<string>;
  let primero: string | null = null;
  try {
    iterador = streamTexto({
      tarea: "litigia",
      sistema: SISTEMA_LITIGIA,
      contexto: contextoLitigIA(),
      mensajes: mensajesLitigIA(parsed.data),
      esfuerzo: "low",
      maxTokens: 1500,
      plazoMs: PLAZO_MS,
      signal: request.signal,
    });
    // Se espera el primer fragmento para poder responder con un error si la IA falla de entrada.
    const r = await iterador.next();
    primero = r.done ? null : r.value;
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("No se pudo consultar a la IA.");
    return Response.json({ error: e.message }, { status: e.estado === 499 ? 499 : e.estado >= 500 ? 502 : e.estado });
  }
  if (primero === null) return Response.json({ error: "La IA no respondió." }, { status: 502 });
  const inicio = primero;

  const cuerpo = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode(inicio));
      try {
        for await (const trozo of iterador) controller.enqueue(encoder.encode(trozo));
      } catch {
        // Si se corta a mitad de camino, queda lo ya transmitido.
      } finally {
        controller.close();
      }
    },
  });
  return new Response(cuerpo, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Motor": "ia" } });
}
