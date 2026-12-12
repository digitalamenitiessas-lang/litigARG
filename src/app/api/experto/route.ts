import { juezConCatedra, rivalConCatedra } from "@/lib/catalogo";
import { ErrorIA, generar, iaDisponible, leerJson } from "@/lib/ia/cliente";
import { ExpertoRequestSchema, ExpertoSchema, SISTEMA_EXPERTO, expertosValidos, instruccionExperto, type ExpertoRespuesta } from "@/lib/ia/experto";
import { cupoIA } from "@/lib/ia/limite";
import { bloqueExpediente } from "@/lib/ia/prompts";
import { juezPorId, rivalPorId } from "@/lib/npcs";

export const maxDuration = 120;

/** Plazo de la IA: deja 30 s del maxDuration para responder con el error antes de que corten la función. */
const PLAZO_MS = (maxDuration - 30) * 1000;
/** Tope del cuerpo: el caso, el contexto de la cátedra y hasta seis momentos con unas pocas entradas del acta cada uno. */
const MAX_CUERPO = 2 * 1024 * 1024;

/** "Cómo lo haría un experto": la versión experta de los momentos flojos de la audiencia. Sin IA no hay versión demo. */
export async function POST(request: Request) {
  const leido = await leerJson(request, MAX_CUERPO);
  if (!leido.ok) return leido.respuesta;
  const parsed = ExpertoRequestSchema.safeParse(leido.cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  const req = parsed.data;

  if (!iaDisponible()) {
    return Response.json({ error: "Para ver cómo lo haría un experto hace falta la IA, y este servidor no la tiene configurada." }, { status: 503 });
  }
  const cupo = cupoIA(request, "experto");
  if (!cupo.ok) return Response.json({ error: cupo.motivo }, { status: 429 });

  try {
    const contexto = bloqueExpediente(
      req.caso,
      req.parteUsuario,
      rivalConCatedra(rivalPorId(req.rivalId), req.catedra),
      juezConCatedra(juezPorId(req.juezId), req.catedra),
      [],
      req.catedra,
    );
    const datos = await generar({
      tarea: "experto",
      schema: ExpertoSchema,
      sistema: SISTEMA_EXPERTO,
      contexto,
      instruccion: instruccionExperto(req),
      esfuerzo: "medium",
      maxTokens: 6000,
      plazoMs: PLAZO_MS,
      signal: request.signal,
    });
    const expertos = expertosValidos(datos, req);
    if (!Object.keys(expertos).length) throw new ErrorIA("La IA no devolvió ninguna versión experta. Probá de nuevo.");
    return Response.json({ expertos } satisfies ExpertoRespuesta);
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("Error inesperado al consultar al experto.");
    return Response.json({ error: e.message }, { status: e.estado });
  }
}
