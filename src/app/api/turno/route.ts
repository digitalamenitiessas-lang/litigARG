import { formaPregunta, preguntasPrevias } from "@/lib/analisis";
import { ErrorIA, generar, iaDisponible, leerJson } from "@/lib/ia/cliente";
import { cupoIA } from "@/lib/ia/limite";
import { demoAlegatoRival, demoAlegatoUsuario, demoPreguntaRival, demoPreguntaUsuario } from "@/lib/ia/demo";
import {
  AlegatoRivalSchema,
  AlegatoUsuarioSchema,
  PreguntaRivalSchema,
  RespuestaPreguntaUsuarioSchema,
  TurnoRequestSchema,
  type TurnoRequest,
} from "@/lib/ia/esquemas";
import { juezConCatedra, rivalConCatedra } from "@/lib/catalogo";
import {
  sistemaNpc,
  bloqueActa,
  bloqueExpediente,
  instruccionAlegatoRival,
  instruccionAlegatoUsuario,
  instruccionPreguntaRival,
  instruccionPreguntaUsuario,
} from "@/lib/ia/prompts";
import { juezPorId, rivalPorId } from "@/lib/npcs";
import { proposicionesDe } from "@/lib/teoria";
import type { Caso, Paso } from "@/lib/types";

export const maxDuration = 120;

/** Plazo de la IA: deja 30 s del maxDuration para responder con el motor demo. */
const PLAZO_MS = (maxDuration - 30) * 1000;
/** Tope del cuerpo, por encima de lo máximo que admite TurnoRequestSchema (unos 2 M caracteres, casi todo el acta). */
const MAX_CUERPO = 3 * 1024 * 1024;

function demo(req: TurnoRequest) {
  switch (req.accion) {
    case "pregunta_usuario":
      return demoPreguntaUsuario(req);
    case "pregunta_rival":
      return demoPreguntaRival(req);
    case "alegato_usuario":
      return demoAlegatoUsuario(req);
    case "alegato_rival":
      return demoAlegatoRival(req);
  }
}

/** Lleva un efecto del modelo al rango que le pide su esquema (ver los .describe() de esquemas.ts). */
const acotar = (v: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(v)));

/** Números desde 1 que devolvió el modelo -> índices desde 0 válidos, sin repetir. */
function aIndices(numeros: number[], largo: number): number[] {
  return [...new Set(numeros.map((n) => n - 1).filter((i) => Number.isInteger(i) && i >= 0 && i < largo))];
}

function hechosValidos(caso: Caso, paso: Paso, h: { revela: number[]; admite: number[] }) {
  const t = paso.kind === "examen" ? caso.testigos.find((x) => x.id === paso.testigoId) : undefined;
  return { revela: aIndices(h.revela, t?.sabe.length ?? 0), admite: aIndices(h.admite, t?.debilidades.length ?? 0) };
}

async function conIA(req: TurnoRequest, signal: AbortSignal) {
  const rival = rivalConCatedra(rivalPorId(req.rivalId), req.catedra);
  const juez = juezConCatedra(juezPorId(req.juezId), req.catedra);
  const contexto = bloqueExpediente(req.caso, req.parteUsuario, rival, juez, req.patrones, req.catedra);
  const SISTEMA_NPC = sistemaNpc(req.catedra);
  const acta = `Acta de la audiencia hasta ahora:\n${bloqueActa(req.caso, req.acta)}\n\n`;
  const paso = req.paso;
  const llamada = { plazoMs: PLAZO_MS, signal, tarea: `turno ${req.accion}` };

  if (req.accion === "pregunta_usuario" && paso.kind === "examen") {
    const texto = req.texto ?? "";
    const r = await generar({
      schema: RespuestaPreguntaUsuarioSchema,
      sistema: SISTEMA_NPC,
      contexto,
      instruccion: acta + instruccionPreguntaUsuario(req.caso, paso, texto, formaPregunta(texto), rival, req.modo),
      esfuerzo: "low",
      ...llamada,
    });
    return {
      ...r,
      efecto: { conviccion: acotar(r.efecto.conviccion, -15, 15), credibilidad: acotar(r.efecto.credibilidad, -10, 5) },
      hechos: r.respuesta ? hechosValidos(req.caso, paso, r.hechos) : { revela: [], admite: [] },
    };
  }
  if (req.accion === "pregunta_rival" && paso.kind === "examen") {
    const n = req.numeroPregunta ?? 1;
    const r = await generar({
      schema: PreguntaRivalSchema,
      sistema: SISTEMA_NPC,
      contexto,
      instruccion: acta + instruccionPreguntaRival(req.caso, paso, n, req.totalPreguntas ?? 4, rival, preguntasPrevias(req.acta, req.pasoIdx)),
      esfuerzo: "low",
      ...llamada,
    });
    return { ...r, efecto: { conviccion: acotar(r.efecto.conviccion, -12, 4) }, hechos: hechosValidos(req.caso, paso, r.hechos) };
  }
  if (req.accion === "alegato_usuario" && paso.kind === "alegato") {
    const propias = proposicionesDe(req.caso, req.parteUsuario);
    const r = await generar({
      schema: AlegatoUsuarioSchema,
      sistema: SISTEMA_NPC,
      contexto,
      instruccion:
        acta +
        instruccionAlegatoUsuario(
          req.caso,
          paso,
          req.texto ?? "",
          req.modo,
          req.oratoria,
          propias.map((p) => p.texto),
        ),
      esfuerzo: "low",
      ...llamada,
    });
    return {
      ...r,
      efecto: { conviccion: acotar(r.efecto.conviccion, -20, 20), credibilidad: acotar(r.efecto.credibilidad, -10, 5) },
      proposiciones: aIndices(r.proposiciones, propias.length).map((i) => propias[i].id),
    };
  }
  if (req.accion === "alegato_rival" && paso.kind === "alegato") {
    const r = await generar({
      schema: AlegatoRivalSchema,
      sistema: SISTEMA_NPC,
      contexto,
      instruccion: acta + instruccionAlegatoRival(req.caso, paso, rival),
      esfuerzo: "medium",
      ...llamada,
    });
    return { ...r, efecto: { conviccion: acotar(r.efecto.conviccion, -20, 0) } };
  }
  throw new ErrorIA("La acción no corresponde al paso actual de la audiencia.", 400);
}

export async function POST(request: Request) {
  const leido = await leerJson(request, MAX_CUERPO);
  if (!leido.ok) return leido.respuesta;
  const parsed = TurnoRequestSchema.safeParse(leido.cuerpo);
  if (!parsed.success) {
    return Response.json({ error: "Solicitud con formato inválido.", detalle: parsed.error.issues.slice(0, 3) }, { status: 400 });
  }
  const req = parsed.data;
  const paso = req.paso;
  if (paso.kind === "examen" && !req.caso.testigos.some((t) => t.id === paso.testigoId)) {
    return Response.json({ error: "El testigo de este paso no está en el expediente." }, { status: 400 });
  }

  if (!iaDisponible() || req.forzarDemo) {
    return Response.json({ motor: "demo", datos: demo(req) });
  }
  const cupo = cupoIA(request, "turno");
  if (!cupo.ok) return Response.json({ motor: "demo", aviso: cupo.motivo, datos: demo(req) });
  try {
    const datos = await conIA(req, request.signal);
    return Response.json({ motor: "ia", datos });
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("Error inesperado del motor.");
    if (e.estado === 400 && e.message.startsWith("La acción")) {
      return Response.json({ error: e.message }, { status: 400 });
    }
    // La audiencia no se corta: se continúa con el motor de demostración y se avisa.
    return Response.json({ motor: "demo", aviso: e.message, datos: demo(req) });
  }
}
