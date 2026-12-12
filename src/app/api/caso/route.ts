import { segun } from "@/lib/edicion";
import { ErrorIA, generar, iaDisponible, leerJson } from "@/lib/ia/cliente";
import { cupoIA } from "@/lib/ia/limite";
import { CasoGeneradoSchema, CasoSchema, GenerarCasoRequestSchema, TOPE } from "@/lib/ia/esquemas";
import { sistemaGenerador } from "@/lib/ia/prompts";
import { NORMAS } from "@/lib/normas";
import type { Caso, CuerpoNormativo, Fuero } from "@/lib/types";

export const maxDuration = 180;

/** Plazo de la IA: deja 30 s del maxDuration para responder (el error) antes de que corten la función. */
const PLAZO_MS = (maxDuration - 30) * 1000;
/** Tope del cuerpo, por encima de lo máximo que admite GenerarCasoRequestSchema (unos 200 k caracteres, casi todo normasCatedra). */
const MAX_CUERPO = 512 * 1024;

/** Recorta un texto generado al tope de CasoSchema; si no, el caso fallaría en cada solicitud posterior. */
const recortar = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const lista = (xs: string[], cantidad: number, largo: number) => xs.slice(0, cantidad).map((x) => recortar(x, largo));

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
  const leido = await leerJson(request, MAX_CUERPO);
  if (!leido.ok) return leido.respuesta;
  const parsed = GenerarCasoRequestSchema.safeParse(leido.cuerpo);
  if (!parsed.success) return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  const { fuero, tema, dificultad, normasCatedra = [], indicaciones } = parsed.data;

  if (!iaDisponible()) {
    return Response.json(
      { error: "Para generar casos con IA hace falta configurar una clave de IA en el servidor (ANTHROPIC_API_KEY u OPENROUTER_API_KEY)." },
      { status: 503 },
    );
  }
  const cupo = cupoIA(request, "caso");
  if (!cupo.ok) return Response.json({ error: cupo.motivo }, { status: 429 });

  // Normas de la base para el fuero, más las que la cátedra agregó para ese fuero.
  const permitidas = [
    ...NORMAS.filter((n) => CUERPOS_POR_FUERO[fuero].includes(n.cuerpo)).map((n) => n.id),
    ...normasCatedra.map((n) => n.id),
  ];
  try {
    const g = await generar({
      tarea: "caso",
      schema: CasoGeneradoSchema,
      sistema: sistemaGenerador(fuero, permitidas, normasCatedra, indicaciones),
      contexto: `Dificultad pedida: ${dificultad} de 3 (1 = hechos simples y testigos claros; 3 = prueba ambigua y testigos con varias contradicciones).`,
      instruccion: `Diseñá un caso nuevo. ${tema ? `Tema propuesto por la persona docente o estudiante: <tema>${tema}</tema>` : `Elegí vos un conflicto frecuente en la práctica ${segun("argentina", "salvadoreña")}.`}`,
      esfuerzo: "medium",
      maxTokens: 16000,
      plazoMs: PLAZO_MS,
      signal: request.signal,
    });
    const id = `ia-${Date.now().toString(36)}`;
    const lado = (l: (typeof g.partes)["A"]) => ({
      nombre: recortar(l.nombre, TOPE.nombre),
      rol: recortar(l.rol, TOPE.nombre),
      pretension: recortar(l.pretension, TOPE.pretension),
      teoria: recortar(l.teoria, TOPE.teoria),
      claves: lista(l.claves, TOPE.claves, TOPE.clave),
    });
    const caso: Caso = {
      id,
      fuero,
      dificultad,
      duracionMin: 20 + dificultad * 5,
      origen: "ia",
      caratula: recortar(g.caratula, TOPE.caratula),
      titulo: recortar(g.titulo, TOPE.titulo),
      resumen: recortar(g.resumen, TOPE.resumen),
      partes: { A: lado(g.partes.A), B: lado(g.partes.B) },
      hechos: lista(g.hechos, TOPE.hechos, TOPE.hecho),
      controvertidos: lista(g.controvertidos, TOPE.controvertidos, TOPE.hecho),
      prueba: g.prueba.slice(0, TOPE.prueba).map((p) => ({
        id: recortar(p.id, TOPE.docId),
        titulo: recortar(p.titulo, TOPE.docTitulo),
        ofrecidaPor: p.ofrecidaPor,
        contenido: recortar(p.contenido, TOPE.docContenido),
      })),
      normas: g.normas.filter((n) => permitidas.includes(n)).slice(0, TOPE.normas),
      habilidades: g.habilidades.slice(0, 3),
      testigos: g.testigos.slice(0, 4).map((t, i) => ({
        id: t.id.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, TOPE.testigoId) || `testigo${i + 1}`,
        nombre: recortar(t.nombre, TOPE.testigoNombre),
        edad: t.edad,
        ocupacion: recortar(t.ocupacion, TOPE.ocupacion),
        ofrecidoPor: t.ofrecidoPor,
        relacion: recortar(t.relacion, TOPE.relacion),
        sabe: lista(t.sabe, TOPE.fichas, TOPE.ficha),
        noSabe: lista(t.noSabe, TOPE.fichas, TOPE.ficha),
        actitud: recortar(t.actitud, TOPE.actitud),
        debilidades: lista(t.debilidades, TOPE.fichas, TOPE.ficha),
        declaracionPrevia: t.declaracionPrevia ? recortar(t.declaracionPrevia, TOPE.declaracion) : undefined,
      })),
    };
    if (!caso.testigos.some((t) => t.ofrecidoPor === "A") || !caso.testigos.some((t) => t.ofrecidoPor === "B")) {
      throw new ErrorIA("El caso generado no tenía testigos de ambas partes. Probá de nuevo.", 422);
    }
    // Lo que se guarda tiene que pasar después por CasoSchema en cada turno, evaluación y alegato.
    if (!CasoSchema.safeParse(caso).success) {
      throw new ErrorIA("El caso generado no tuvo el formato esperado. Probá de nuevo.", 422);
    }
    return Response.json({ caso });
  } catch (err) {
    const e = err instanceof ErrorIA ? err : new ErrorIA("Error inesperado al generar el caso.");
    return Response.json({ error: e.message }, { status: e.estado });
  }
}
