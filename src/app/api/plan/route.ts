import { ErrorIA, generar, iaDisponible, leerJson } from "@/lib/ia/cliente";
import { cupoIA } from "@/lib/ia/limite";
import { PlanRequestSchema, RevisionPlanSchema, hayAlgoQueRevisar, instruccionPlan, limpiarRevision } from "@/lib/ia/plan";
import { bloqueExpediente, sistemaNpc } from "@/lib/ia/prompts";
import { juezConCatedra, rivalConCatedra } from "@/lib/catalogo";
import { juezPorId, rivalPorId } from "@/lib/npcs";

export const maxDuration = 90;

/** Plazo de la IA: deja 30 s del maxDuration para responder con el error. */
const PLAZO_MS = (maxDuration - 30) * 1000;
/**
 * Tope del cuerpo, por encima de lo máximo que admite PlanRequestSchema (cerca de 0,9 M caracteres entre el caso, la
 * cátedra y el plan, y una tilde ocupa dos bytes). Un pedido real pesa unos 10 a 20 KB.
 */
const MAX_CUERPO = 2 * 1024 * 1024;

/** Revisión con IA del plan de la persona antes de entrar a la sala. Sin IA no hay revisión: el motor demo no la inventa. */
export async function POST(request: Request) {
  const leido = await leerJson(request, MAX_CUERPO);
  if (!leido.ok) return leido.respuesta;
  const parsed = PlanRequestSchema.safeParse(leido.cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  const req = parsed.data;
  if (!hayAlgoQueRevisar(req)) {
    return Response.json({ error: "Escribí tu teoría del caso o alguna pregunta para que la IA la revise." }, { status: 400 });
  }
  if (!iaDisponible()) return Response.json({ error: "La revisión necesita la IA, que no está configurada en el servidor." }, { status: 503 });
  const cupo = cupoIA(request, "plan");
  if (!cupo.ok) return Response.json({ error: cupo.motivo }, { status: 429 });

  try {
    const rival = rivalConCatedra(rivalPorId(req.rivalId), req.catedra);
    const juez = juezConCatedra(juezPorId(req.juezId), req.catedra);
    const preguntas = Object.values(req.plan.preguntas).reduce((n, ps) => n + ps.length, 0);
    const datos = await generar({
      tarea: "plan",
      schema: RevisionPlanSchema,
      sistema: sistemaNpc(req.catedra),
      contexto: bloqueExpediente(req.caso, req.parteUsuario, rival, juez, req.patrones ?? [], req.catedra),
      instruccion: instruccionPlan(req, rival),
      esfuerzo: "low",
      // Una nota por pregunta: el tope crece con el plan.
      maxTokens: Math.min(8000, 3000 + 120 * preguntas),
      plazoMs: PLAZO_MS,
      signal: request.signal,
    });
    return Response.json(limpiarRevision(req, datos));
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("Error inesperado al revisar el plan.");
    // Los errores de la API (clave, crédito, solicitud rechazada) son del servidor, no de quien pide: 502.
    const estado = [422, 429, 499, 504].includes(e.estado) ? e.estado : 502;
    return Response.json({ error: e.message }, { status: estado });
  }
}
