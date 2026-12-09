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

const TestigoSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  edad: z.number(),
  ocupacion: z.string(),
  ofrecidoPor: ParteSchema,
  relacion: z.string(),
  sabe: z.array(z.string()),
  noSabe: z.array(z.string()),
  actitud: z.string(),
  debilidades: z.array(z.string()),
  declaracionPrevia: z.string().optional(),
});

const LadoSchema = z.object({
  nombre: z.string(),
  rol: z.string(),
  pretension: z.string(),
  teoria: z.string(),
  claves: z.array(z.string()),
});

export const CasoSchema = z.object({
  id: z.string().max(80),
  fuero: z.enum(["laboral", "civil", "penal"]),
  caratula: z.string().max(300),
  titulo: z.string().max(200),
  resumen: z.string().max(1500),
  dificultad: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  duracionMin: z.number(),
  habilidades: z.array(DimensionSchema),
  partes: z.object({ A: LadoSchema, B: LadoSchema }),
  hechos: z.array(z.string()).max(20),
  controvertidos: z.array(z.string()).max(12),
  prueba: z
    .array(
      z.object({
        id: z.string(),
        titulo: z.string(),
        ofrecidaPor: z.enum(["A", "B", "comun"]),
        contenido: z.string(),
      }),
    )
    .max(12),
  testigos: z.array(TestigoSchema).min(1).max(5),
  normas: z.array(z.string()).max(30),
  origen: z.enum(["curado", "ia"]),
});

const EntradaSchema = z.object({
  id: z.string(),
  hablante: z.enum(["juez", "A", "B", "testigo", "sistema", "mentor"]),
  nombre: z.string(),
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
    testigoId: z.string(),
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
  motivos: z
    .record(z.string(), z.object({ definicion: z.string().max(500), activo: z.boolean(), enDirecto: z.boolean(), enContra: z.boolean() }))
    .optional(),
  indicacionesNpc: z.string().max(3000).optional(),
  indicacionesEvaluador: z.string().max(3000).optional(),
  exigencia: z.enum(["formativa", "estandar", "exigente"]).optional(),
});

export const ContextoSchema = z.object({
  caso: CasoSchema,
  parteUsuario: ParteSchema,
  rivalId: z.string(),
  juezId: z.string(),
  modo: z.enum(["guiado", "competencia"]),
  paso: PasoSchema,
  pasoIdx: z.number(),
  acta: z.array(EntradaSchema).max(200),
  patrones: z.array(z.string()).max(12),
  forzarDemo: z.boolean().optional(),
  catedra: CatedraSchema.optional(),
});

export const TurnoRequestSchema = ContextoSchema.extend({
  accion: z.enum(["pregunta_usuario", "pregunta_rival", "alegato_usuario", "alegato_rival"]),
  texto: z.string().max(5000).optional(),
  numeroPregunta: z.number().optional(),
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
const efecto = () =>
  z.object({
    conviccion: z.number().describe("Cambio en la convicción del tribunal a favor de la parte usuaria, entre -15 y 15."),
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
  efecto: efecto(),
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
  rivalId: z.string(),
  juezId: z.string(),
  acta: z.array(EntradaSchema).max(400),
  stats: z.record(z.string(), z.number()),
  conviccion: z.number(),
  credibilidad: z.number(),
  forzarDemo: z.boolean().optional(),
  escena: z.string().max(200).optional(),
  dimensionesEscena: z.array(DimensionSchema).optional(),
  plan: z
    .object({ teoria: z.string().max(1000), preguntas: z.record(z.string(), z.array(z.string().max(500)).max(12)) })
    .optional(),
  oratoria: z.string().max(600).optional(),
  catedra: CatedraSchema.optional(),
  teoria: z.array(TeoriaEvaluarSchema).max(8).optional(),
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

/** Esquema para structured outputs: sin restricciones de longitud y sin campos opcionales. */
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
      sabe: z.array(z.string()),
      noSabe: z.array(z.string()),
      actitud: z.string(),
      debilidades: z.array(z.string()),
      declaracionPrevia: z.string().nullable(),
    }),
  ),
  normas: z.array(z.string()),
});

/* ------------- Alegato del rival (texto en streaming) ------------- */

export const AlegatoStreamRequestSchema = ContextoSchema;
