import { ErrorIA, generar, iaDisponible } from "@/lib/ia/cliente";
import { demoEvaluacion } from "@/lib/ia/demo";
import { EvaluacionSchema, EvaluarRequestSchema } from "@/lib/ia/esquemas";
import { SISTEMA_EVALUADOR, bloqueActa, bloqueExpediente, instruccionEvaluacion } from "@/lib/ia/prompts";
import { juezConCatedra, rivalConCatedra } from "@/lib/catalogo";
import { juezPorId, rivalPorId } from "@/lib/npcs";
import type { Evaluacion } from "@/lib/types";

export const maxDuration = 180;

export async function POST(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "Cuerpo de la solicitud inválido." }, { status: 400 });
  }
  const parsed = EvaluarRequestSchema.safeParse(cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  const req = parsed.data;
  const demo = () => demoEvaluacion(req);

  if (!iaDisponible() || req.forzarDemo) return Response.json({ motor: "demo", datos: demo() });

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
      schema: EvaluacionSchema,
      sistema: SISTEMA_EVALUADOR,
      contexto,
      instruccion: `Acta completa de la audiencia:\n${bloqueActa(req.caso, req.acta, 400)}\n\n${instruccionEvaluacion(req.caso, req.parteUsuario, req.stats, req.conviccion, req.credibilidad, { escena: req.escena, plan: req.plan, oratoria: req.oratoria, ctx: req.catedra, teoria: req.teoria })}`,
      esfuerzo: "high",
      maxTokens: 16000,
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
