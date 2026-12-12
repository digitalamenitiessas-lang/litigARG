import { ErrorIA, generar, iaDisponible, leerJson } from "@/lib/ia/cliente";
import { cupoIA } from "@/lib/ia/limite";
import { demoEvaluacion } from "@/lib/ia/demo";
import { EvaluacionSchema, EvaluarRequestSchema } from "@/lib/ia/esquemas";
import { SISTEMA_EVALUADOR, bloqueActa, bloqueExpediente, instruccionEvaluacion } from "@/lib/ia/prompts";
import { juezConCatedra, rivalConCatedra } from "@/lib/catalogo";
import { juezPorId, rivalPorId } from "@/lib/npcs";
import type { Evaluacion } from "@/lib/types";

export const maxDuration = 180;

/** Plazo de la IA: deja 30 s del maxDuration para responder con la evaluación demo. */
const PLAZO_MS = (maxDuration - 30) * 1000;
/** Tope del cuerpo, por encima de lo máximo que admite EvaluarRequestSchema (unos 3,4 M caracteres: 400 entradas de acta de hasta 6000). */
const MAX_CUERPO = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const leido = await leerJson(request, MAX_CUERPO);
  if (!leido.ok) return leido.respuesta;
  const parsed = EvaluarRequestSchema.safeParse(leido.cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  const req = parsed.data;
  const demo = () => demoEvaluacion(req);

  if (!iaDisponible() || req.forzarDemo) return Response.json({ motor: "demo", datos: demo() });
  const cupo = cupoIA(request, "evaluar");
  if (!cupo.ok) return Response.json({ motor: "demo", aviso: cupo.motivo, datos: demo() });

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
      tarea: "evaluar",
      schema: EvaluacionSchema,
      sistema: SISTEMA_EVALUADOR,
      contexto,
      instruccion: `Acta completa de la audiencia:\n${bloqueActa(req.caso, req.acta, 400)}\n\n${instruccionEvaluacion(req.caso, req.parteUsuario, req.stats, req.conviccion, req.credibilidad, { escena: req.escena, plan: req.plan, oratoria: req.oratoria, ctx: req.catedra, teoria: req.teoria })}`,
      esfuerzo: "high",
      maxTokens: 16000,
      plazoMs: PLAZO_MS,
      signal: request.signal,
    });
    const normalizada: Evaluacion = {
      ...datos,
      dimensiones: datos.dimensiones.map((d) => ({ ...d, puntaje: Math.max(1, Math.min(5, Math.round(d.puntaje))) })),
    };
    return Response.json({ motor: "ia", datos: normalizada });
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("Error inesperado del evaluador.");
    return Response.json({ motor: "demo", aviso: e.message, datos: demo() });
  }
}
