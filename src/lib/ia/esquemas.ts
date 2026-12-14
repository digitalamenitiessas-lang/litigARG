import { z } from "zod";

/* ------------- Esquemas compartidos (cliente y servidor) ------------- */

export const MotivoSchema = z.enum([
  "sugestiva",
  "capciosa",
  "impertinente",
  "repetitiva",
  "conclusiva",
  "compuesta",
  "hostigante",
  "especulativa",
]);

const DimensionSchema = z.enum(["teoria", "directo", "contra", "objeciones", "fundamentacion", "persuasion"]);
const ParteSchema = z.enum(["A", "B"]);

/** z.record no tiene .max(): tope de claves (y de su largo) para que el cuerpo no crezca sin límite. */
const registro = <T extends z.ZodType>(valor: T, maxClaves: number) =>
  z.record(z.string().max(60), valor).refine((r) => Object.keys(r).length <= maxClaves, `Hasta ${maxClaves} claves.`);

/**
 * Topes de un caso: los valida CasoSchema y el generador (api/caso) recorta a estos mismos.
 * Holgados: entre 2 y 10 veces lo más largo de los casos curados de ambas ediciones.
 */
export const TOPE = {
  id: 80,
  caratula: 300,
  titulo: 200,
  resumen: 1500,
  hechos: 20,
  controvertidos: 12,
  hecho: 800,
  prueba: 12,
  docId: 20,
  docTitulo: 200,
  docContenido: 1500,
  testigos: 5,
  normas: 30,
  normaId: 60,
  // Partes
  nombre: 200,
  pretension: 1000,
  teoria: 1500,
  claves: 12,
  clave: 400,
  // Testigos
  testigoId: 40,
  testigoNombre: 120,
  ocupacion: 200,
  relacion: 400,
  actitud: 400,
  declaracion: 1000,
  fichas: 15,
  ficha: 500,
} as const;

const TestigoSchema = z.object({
  id: z.string().max(TOPE.testigoId),
  nombre: z.string().max(TOPE.testigoNombre),
  edad: z.number(),
  ocupacion: z.string().max(TOPE.ocupacion),
  femenina: z.boolean().optional(),
  ofrecidoPor: ParteSchema,
  relacion: z.string().max(TOPE.relacion),
  sabe: z.array(z.string().max(TOPE.ficha)).max(TOPE.fichas),
  noSabe: z.array(z.string().max(TOPE.ficha)).max(TOPE.fichas),
  actitud: z.string().max(TOPE.actitud),
  debilidades: z.array(z.string().max(TOPE.ficha)).max(TOPE.fichas),
  declaracionPrevia: z.string().max(TOPE.declaracion).optional(),
});

const LadoSchema = z.object({
  nombre: z.string().max(TOPE.nombre),
  rol: z.string().max(TOPE.nombre),
  pretension: z.string().max(TOPE.pretension),
  teoria: z.string().max(TOPE.teoria),
  claves: z.array(z.string().max(TOPE.clave)).max(TOPE.claves),
});

/* Teoría del caso en proposiciones fácticas (ver Proposicion en lib/types.ts). */
const indice = () => z.number().int().min(0).max(50);
const FuentePropSchema = z.object({
  testigo: z.string().max(TOPE.testigoId).optional(),
  sabe: indice().optional(),
  debilidad: indice().optional(),
  documento: z.string().max(TOPE.docId).optional(),
  dato: z.string().max(200),
});
const ProposicionSchema = z.object({
  id: z.string().max(20),
  texto: z.string().max(300),
  controvertido: indice().optional(),
  fuentes: z.array(FuentePropSchema).max(12),
  riesgos: z.array(z.object({ testigo: z.string().max(TOPE.testigoId), debilidad: indice(), dato: z.string().max(200) })).max(8),
  normas: z.array(z.object({ id: z.string().max(TOPE.normaId), porque: z.string().max(300) })).max(6),
  porque: z.string().max(300).optional(),
  enAlegato: z.boolean().optional(),
});

export const CasoSchema = z.object({
  id: z.string().max(TOPE.id),
  fuero: z.enum(["laboral", "civil", "penal"]),
  caratula: z.string().max(TOPE.caratula),
  titulo: z.string().max(TOPE.titulo),
  resumen: z.string().max(TOPE.resumen),
  dificultad: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  duracionMin: z.number(),
  habilidades: z.array(DimensionSchema).max(6),
  partes: z.object({ A: LadoSchema, B: LadoSchema }),
  hechos: z.array(z.string().max(TOPE.hecho)).max(TOPE.hechos),
  controvertidos: z.array(z.string().max(TOPE.hecho)).max(TOPE.controvertidos),
  prueba: z
    .array(
      z.object({
        id: z.string().max(TOPE.docId),
        titulo: z.string().max(TOPE.docTitulo),
        ofrecidaPor: z.enum(["A", "B", "comun"]),
        contenido: z.string().max(TOPE.docContenido),
      }),
    )
    .max(TOPE.prueba),
  testigos: z.array(TestigoSchema).min(1).max(TOPE.testigos),
  normas: z.array(z.string().max(TOPE.normaId)).max(TOPE.normas),
  origen: z.enum(["curado", "ia"]),
  tribunal: z.enum(["sentencia", "jurado"]).optional(),
  codigoProcesal: z.enum(["CPPTuc", "CPPF"]).optional(),
  jurisdiccion: z.string().max(120).optional(),
  proposiciones: z
    .object({ A: z.array(ProposicionSchema).max(8).optional(), B: z.array(ProposicionSchema).max(8).optional() })
    .optional(),
});

const EntradaSchema = z.object({
  id: z.string().max(80),
  hablante: z.enum(["juez", "A", "B", "testigo", "sistema", "mentor"]),
  nombre: z.string().max(200),
  texto: z.string().max(6000),
  tipo: z.enum(["apertura", "alegato", "pregunta", "respuesta", "objecion", "resolucion", "nota", "veredicto"]),
  paso: z.number(),
  motivo: MotivoSchema.optional(),
  haLugar: z.boolean().optional(),
});

const PasoSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("apertura") }),
  z.object({ kind: z.literal("alegato"), momento: z.enum(["apertura", "cierre"]), parte: ParteSchema }),
  z.object({
    kind: z.literal("examen"),
    testigoId: z.string().max(TOPE.testigoId),
    tipo: z.enum(["directo", "contra"]),
    examinador: ParteSchema,
  }),
  z.object({ kind: z.literal("ultima_palabra") }),
  z.object({ kind: z.literal("veredicto") }),
]);

/** Ajustes de la cátedra que rigen la audiencia (ver lib/catalogo.ts). */
export const CatedraSchema = z.object({
  curso: z.string().max(120).optional(),
  rival: z.object({ errores: z.number(), objeta: z.number(), aprende: z.boolean() }).optional(),
  juez: z.object({ rigor: z.number() }).optional(),
  normas: z
    .array(z.object({ id: z.string().max(60), cuerpo: z.string().max(40), articulo: z.string().max(30), titulo: z.string().max(200), sintesis: z.string().max(2000) }))
    .max(80),
  cuerpos: z.array(z.object({ sigla: z.string().max(40), nombre: z.string().max(160), ley: z.string().max(80) })).max(20),
  fallos: z
    .array(
      z.object({
        id: z.string().max(80),
        nombreCorto: z.string().max(80),
        autos: z.string().max(300),
        tribunal: z.string().max(160),
        fecha: z.string().max(20),
        sumario: z.string().max(2000),
      }),
    )
    .max(40),
  motivos: registro(z.object({ definicion: z.string().max(500), activo: z.boolean(), enDirecto: z.boolean(), enContra: z.boolean() }), 20).optional(),
  indicacionesNpc: z.string().max(3000).optional(),
  indicacionesEvaluador: z.string().max(3000).optional(),
  exigencia: z.enum(["formativa", "estandar", "exigente"]).optional(),
});

export const PatronSchema = z.enum([
  "sugestivas_en_directo",
  "no_objeta",
  "objeciones_infundadas",
  "contra_abierto",
  "preguntas_compuestas",
  "alegato_sin_prueba",
  "no_cita_normas",
  "citas_imprecisas",
  "alegato_desordenado",
  "pierde_control_testigo",
]);

/** Patrones que manda el navegador: uno que ya no existe (guardado por una versión anterior) se descarta en lugar de rechazar cada turno. */
const PatronesRecibidosSchema = z
  .array(z.string().max(40))
  .max(20)
  .transform((xs) => xs.filter((x): x is z.infer<typeof PatronSchema> => PatronSchema.safeParse(x).success).slice(0, 12));

export const ContextoSchema = z.object({
  caso: CasoSchema,
  parteUsuario: ParteSchema,
  rivalId: z.string().max(80),
  juezId: z.string().max(80),
  modo: z.enum(["guiado", "competencia"]),
  paso: PasoSchema,
  pasoIdx: z.number(),
  acta: z.array(EntradaSchema).max(200),
  patrones: PatronesRecibidosSchema,
  forzarDemo: z.boolean().optional(),
  catedra: CatedraSchema.optional(),
});

export const TurnoRequestSchema = ContextoSchema.extend({
  accion: z.enum(["pregunta_usuario", "pregunta_rival", "alegato_usuario", "alegato_rival"]),
  texto: z.string().max(5000).optional(),
  numeroPregunta: z.number().int().min(1).max(10).optional(),
  /** Cantidad de preguntas del rival en este examen (la fija la cátedra). */
  totalPreguntas: z.number().int().min(1).max(10).optional(),
  oratoria: z.string().max(300).optional(),
});

export type TurnoRequest = z.infer<typeof TurnoRequestSchema>;

/* ------------- Salidas de los NPC (structured outputs) ------------- */

const calidad = () =>
  z.enum(["brillante", "buena", "imprecisa", "error"]).describe("Valoración de la intervención de la persona usuaria, como en el análisis de una partida de ajedrez.");
const estadoTestigo = () =>
  z.enum(["sereno", "seguro", "nervioso", "incómodo", "a la defensiva", "hostil"]).describe("Estado emocional del testigo después de responder.");

// Fábricas: cada uso es una instancia nueva para que el JSON Schema no use $ref.
// Los rangos de los efectos se vuelven a aplicar en api/turno: si cambian acá, cambian allá.
const efecto = (conviccion = 15) =>
  z.object({
    conviccion: z.number().describe(`Cambio en la convicción del tribunal a favor de la parte usuaria, entre -${conviccion} y ${conviccion}.`),
    credibilidad: z.number().describe("Cambio en la credibilidad de la parte usuaria, entre -10 y 5."),
  });

/**
 * Qué hechos de la ficha del testigo quedaron dichos en una respuesta, con los números (desde 1) con que la
 * instrucción le muestra la ficha al modelo. El servidor los valida y los devuelve como índices desde 0.
 */
const HechosSchema = z.object({
  revela: z
    .array(z.number().int())
    .describe('Números de la lista "Sabe" de la ficha que la respuesta afirma, aunque sea con otras palabras. Vacía si niega, no le consta o no hay respuesta.'),
  admite: z
    .array(z.number().int())
    .describe('Números de la lista "Debilidades" que el testigo reconoce en la respuesta, aunque sea con un "sí". Vacía si no reconoce ninguna.'),
});

export const RespuestaPreguntaUsuarioSchema = z.object({
  objecion: z
    .object({
      motivo: MotivoSchema,
      fundamento: z.string().describe("Lo que dice el abogado rival al objetar, una oración."),
    })
    .nullable(),
  resolucion: z
    .object({
      haLugar: z.boolean(),
      texto: z.string().describe("Lo que dice el tribunal al resolver, una o dos oraciones."),
    })
    .nullable(),
  respuesta: z.string().nullable().describe("Respuesta del testigo; null si la objeción fue admitida."),
  efecto: efecto(),
  calidad: calidad(),
  porque: z.string().describe("Una oración: por qué la intervención merece esa valoración y por qué se movió la convicción."),
  estadoTestigo: estadoTestigo(),
  mentor: z.string().nullable().describe("Consejo breve para la persona en formación; null en modo competencia."),
  hechos: HechosSchema,
});

export const PreguntaRivalSchema = z.object({
  pregunta: z.string(),
  objetable: z.boolean(),
  motivo: MotivoSchema.nullable(),
  explicacion: z.string().describe("Por qué la pregunta es o no objetable, una oración pedagógica."),
  respuesta: z.string().describe("Respuesta del testigo si nadie objeta."),
  intencion: z.string().describe("Qué busca el abogado rival con esta pregunta, una frase breve."),
  estadoTestigo: estadoTestigo(),
  efecto: z.object({
    conviccion: z.number().describe("Cambio en la convicción a favor de la parte usuaria si el testigo responde, entre -12 y 4."),
  }),
  hechos: HechosSchema,
});

export const AlegatoUsuarioSchema = z.object({
  observacion: z.string().nullable().describe("Breve comentario del tribunal, solo si corresponde; null si no."),
  // El mismo rango que pide instruccionAlegatoUsuario.
  efecto: efecto(20),
  calidad: calidad(),
  porque: z.string().describe("Una oración: por qué el alegato merece esa valoración."),
  mentor: z.string().nullable(),
  proposiciones: z
    .array(z.number().int())
    .describe("Números de las proposiciones fácticas de la parte usuaria que el alegato sostiene, según el listado de la instrucción."),
});

export const AlegatoRivalSchema = z.object({
  texto: z.string(),
  efecto: z.object({
    conviccion: z.number().describe("Cambio en la convicción a favor de la parte usuaria, entre -20 y 0."),
  }),
});

/** Índices desde 0 en la ficha del testigo. Solo los trae el motor con IA; el demo los deja afuera. */
export type Hechos = z.infer<typeof HechosSchema>;
export type RespuestaPreguntaUsuario = Omit<z.infer<typeof RespuestaPreguntaUsuarioSchema>, "hechos"> & { hechos?: Hechos };
export type PreguntaRival = Omit<z.infer<typeof PreguntaRivalSchema>, "hechos"> & { hechos?: Hechos };
/** proposiciones: ids de las proposiciones que el alegato sostiene (solo con IA). */
export type AlegatoUsuario = Omit<z.infer<typeof AlegatoUsuarioSchema>, "proposiciones"> & { proposiciones?: string[] };
export type AlegatoRival = z.infer<typeof AlegatoRivalSchema>;

/* ------------- Evaluación final ------------- */

/** El mapa de la teoría del caso al cerrar la audiencia, tal como lo calculó la sala. */
export const TeoriaEvaluarSchema = z.object({
  numero: z.number().int(),
  texto: z.string().max(400),
  estado: z.enum(["pendiente", "acreditada", "fragil", "caida"]),
  alegada: z.boolean(),
  movimientos: z.array(z.string().max(400)).max(8),
});
export type TeoriaEvaluar = z.infer<typeof TeoriaEvaluarSchema>;

export const EvaluarRequestSchema = z.object({
  caso: CasoSchema,
  parteUsuario: ParteSchema,
  rivalId: z.string().max(80),
  juezId: z.string().max(80),
  acta: z.array(EntradaSchema).max(400),
  stats: registro(z.number(), 40),
  conviccion: z.number(),
  credibilidad: z.number(),
  forzarDemo: z.boolean().optional(),
  escena: z.string().max(200).optional(),
  dimensionesEscena: z.array(DimensionSchema).max(6).optional(),
  plan: z.object({ teoria: z.string().max(1000), preguntas: registro(z.array(z.string().max(500)).max(12), 10) }).optional(),
  oratoria: z.string().max(600).optional(),
  catedra: CatedraSchema.optional(),
  teoria: z.array(TeoriaEvaluarSchema).max(8).optional(),
});

export const EvaluacionSchema = z.object({
  sentencia: z.object({
    resultado: z.enum(["A", "B", "parcial"]),
    texto: z.string(),
  }),
  dimensiones: z.array(
    z.object({
      id: DimensionSchema,
      puntaje: z.number().describe("Entero de 1 a 5."),
      evidencia: z.string().describe("Cita textual breve del acta, de una intervención de la persona usuaria."),
      mejora: z.string(),
    }),
  ),
  fortalezas: z.array(z.string()),
  aMejorar: z.array(z.string()),
  patrones: z.array(PatronSchema),
  resumen: z.string(),
});

/* ------------- Generación de casos ------------- */

export const GenerarCasoRequestSchema = z.object({
  fuero: z.enum(["laboral", "civil", "penal"]),
  tema: z.string().max(600).optional(),
  dificultad: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  /** Normas que la cátedra agregó para el fuero: el generador puede usarlas. */
  normasCatedra: CatedraSchema.shape.normas.optional(),
  indicaciones: z.string().max(3000).optional(),
});

/**
 * Esquema para structured outputs: sin restricciones de longitud (un tope incumplido haría fallar toda la
 * generación) y sin campos opcionales. api/caso recorta el resultado a TOPE. minItems 1 sí lo aplica la API.
 */
const ladoGen = () =>
  z.object({
    nombre: z.string(),
    rol: z.string(),
    pretension: z.string(),
    teoria: z.string(),
    claves: z.array(z.string()),
  });

export const CasoGeneradoSchema = z.object({
  caratula: z.string(),
  titulo: z.string(),
  resumen: z.string(),
  habilidades: z.array(DimensionSchema),
  partes: z.object({ A: ladoGen(), B: ladoGen() }),
  hechos: z.array(z.string()),
  controvertidos: z.array(z.string()),
  prueba: z.array(
    z.object({
      id: z.string(),
      titulo: z.string(),
      ofrecidaPor: z.enum(["A", "B", "comun"]),
      contenido: z.string(),
    }),
  ),
  testigos: z.array(
    z.object({
      id: z.string(),
      nombre: z.string(),
      edad: z.number(),
      ocupacion: z.string(),
      ofrecidoPor: ParteSchema,
      relacion: z.string(),
      sabe: z.array(z.string()).min(1),
      noSabe: z.array(z.string()),
      actitud: z.string(),
      debilidades: z.array(z.string()).min(1),
      declaracionPrevia: z.string().nullable(),
    }),
  ),
  normas: z.array(z.string()),
});

/* ------------- Alegato del rival (texto en streaming) ------------- */

export const AlegatoStreamRequestSchema = ContextoSchema;
