import { ErrorIA, generar, iaDisponible, leerJson } from "@/lib/ia/cliente";
import { cupoIA } from "@/lib/ia/limite";
import { PistaRequestSchema, PistaSchema, instruccionPista } from "@/lib/ia/pista";
import { bloqueActa, bloqueExpediente, sistemaNpc } from "@/lib/ia/prompts";
import { juezConCatedra, rivalConCatedra } from "@/lib/catalogo";
import { juezPorId, rivalPorId } from "@/lib/npcs";

export const maxDuration = 60;

const PLAZO_MS = (maxDuration - 15) * 1000;
/** Como /api/turno, más el plan y el estado de las proposiciones. */
const MAX_CUERPO = 3 * 1024 * 1024;

/** Pista de la IA para la próxima pregunta propia. Sin IA no hay pista: el motor demo no la inventa. */
export async function POST(request: Request) {
  const leido = await leerJson(request, MAX_CUERPO);
  if (!leido.ok) return leido.respuesta;
  const parsed = PistaRequestSchema.safeParse(leido.cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  const req = parsed.data;
  const paso = req.paso;
  if (paso.kind !== "examen" || paso.examinador !== req.parteUsuario || !req.caso.testigos.some((t) => t.id === paso.testigoId)) {
    return Response.json({ error: "La pista es para un examen a cargo de la persona." }, { status: 400 });
  }
  if (!iaDisponible()) return Response.json({ error: "La pista necesita la IA, que no está configurada en el servidor." }, { status: 503 });
  const cupo = cupoIA(request, "pista");
  if (!cupo.ok) return Response.json({ error: cupo.motivo }, { status: 429 });

  try {
    const rival = rivalConCatedra(rivalPorId(req.rivalId), req.catedra);
    const juez = juezConCatedra(juezPorId(req.juezId), req.catedra);
    const datos = await generar({
      tarea: "pista",
      schema: PistaSchema,
      // El mismo sistema y expediente que los turnos; el pedido de mentor va en el mensaje.
      sistema: sistemaNpc(req.catedra),
      contexto: bloqueExpediente(req.caso, req.parteUsuario, rival, juez, req.patrones, req.catedra),
      instruccion: `Acta de la audiencia hasta ahora:\n${bloqueActa(req.caso, req.acta)}\n\n${instruccionPista(req.caso, paso, req)}`,
      esfuerzo: "low",
      maxTokens: 3000,
      plazoMs: PLAZO_MS,
      signal: request.signal,
    });
    const numeros = new Set(req.proposiciones?.map((p) => p.numero) ?? []);
    const proposicion = datos.proposicion != null && numeros.has(Math.round(datos.proposicion)) ? Math.round(datos.proposicion) : null;
    return Response.json({ pregunta: datos.pregunta.trim().slice(0, 500), porque: datos.porque.trim().slice(0, 600), proposicion });
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("Error inesperado al pedir la pista.");
    return Response.json({ error: e.message }, { status: e.estado === 499 ? 499 : e.estado >= 500 ? 502 : e.estado });
  }
}
