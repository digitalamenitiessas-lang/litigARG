import { segun } from "@/lib/edicion";
import { ErrorIA, generar, iaDisponible } from "@/lib/ia/cliente";
import { CasoGeneradoSchema, GenerarCasoRequestSchema } from "@/lib/ia/esquemas";
import { sistemaGenerador } from "@/lib/ia/prompts";
import { NORMAS } from "@/lib/normas";
import type { Caso, CuerpoNormativo, Fuero } from "@/lib/types";

export const maxDuration = 180;

const CUERPOS_POR_FUERO = segun<Record<Fuero, CuerpoNormativo[]>>(
  {
    laboral: ["LCT", "CPCCN"],
    civil: ["CCyCN", "LT", "LDC", "CN", "CPCCN"],
    penal: ["CP", "CN", "CADH", "CPPN"],
  },
  {
    laboral: ["CT", "CN", "CPCM"],
    civil: ["CC", "CPCM", "LPC", "LTTTSV", "LPEAT", "LRDM", "CN"],
    penal: ["CP", "CPP", "CN", "CADH"],
  },
);

export async function POST(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "Cuerpo de la solicitud inválido." }, { status: 400 });
  }
  const parsed = GenerarCasoRequestSchema.safeParse(cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  const { fuero, tema, dificultad, normasCatedra = [], indicaciones } = parsed.data;

  if (!iaDisponible()) {
    return Response.json(
      { error: "Para generar casos con IA hace falta configurar ANTHROPIC_API_KEY en el servidor." },
      { status: 503 },
    );
  }

  // Normas de la base para el fuero, más las que la cátedra agregó para ese fuero.
  const permitidas = [
    ...NORMAS.filter((n) => CUERPOS_POR_FUERO[fuero].includes(n.cuerpo)).map((n) => n.id),
    ...normasCatedra.map((n) => n.id),
  ];
  try {
    const g = await generar({
      schema: CasoGeneradoSchema,
      sistema: sistemaGenerador(fuero, permitidas, normasCatedra, indicaciones),
      contexto: `Dificultad pedida: ${dificultad} de 3 (1 = hechos simples y testigos claros; 3 = prueba ambigua y testigos con varias contradicciones).`,
      instruccion: `Diseñá un caso nuevo. ${tema ? `Tema propuesto por la persona docente o estudiante: <tema>${tema}</tema>` : `Elegí vos un conflicto frecuente en la práctica ${segun("argentina", "salvadoreña")}.`}`,
      esfuerzo: "medium",
      maxTokens: 16000,
    });
    const id = `ia-${Date.now().toString(36)}`;
    const caso: Caso = {
      ...g,
      id,
      fuero,
      dificultad,
      duracionMin: 20 + dificultad * 5,
      origen: "ia",
      normas: g.normas.filter((n) => permitidas.includes(n)),
      habilidades: g.habilidades.slice(0, 3),
      testigos: g.testigos.slice(0, 4).map((t, i) => ({
        ...t,
        id: t.id.replace(/[^a-z0-9-]/gi, "").toLowerCase() || `testigo${i + 1}`,
        declaracionPrevia: t.declaracionPrevia ?? undefined,
      })),
    };
    if (!caso.testigos.some((t) => t.ofrecidoPor === "A") || !caso.testigos.some((t) => t.ofrecidoPor === "B")) {
      throw new ErrorIA("El caso generado no tenía testigos de ambas partes. Probá de nuevo.", 422);
    }
    return Response.json({ caso });
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("Error inesperado al generar el caso.");
    return Response.json({ error: e.message }, { status: e.estado });
  }
}
