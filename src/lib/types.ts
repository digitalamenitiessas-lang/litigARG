// Modelo de dominio del simulador, común a LitigARG (Argentina) y LitigaSV (El Salvador).

import type { PreguntaRival, RespuestaPreguntaUsuario } from "./ia/esquemas";

export type Fuero = "laboral" | "civil" | "penal";

/** Lado procesal genérico. A = actora o demandante / fiscalía; B = demandada / defensa. */
export type Parte = "A" | "B";

export type Dimension =
  | "teoria"
  | "directo"
  | "contra"
  | "objeciones"
  | "fundamentacion"
  | "persuasion";

export type MotivoObjecion =
  | "sugestiva"
  | "capciosa"
  | "impertinente"
  | "repetitiva"
  | "conclusiva"
  | "compuesta"
  | "hostigante"
  | "especulativa";

export interface Norma {
  id: string; // p. ej. "LCT-245" (LitigARG) o "CT-58" (LitigaSV)
  cuerpo: CuerpoNormativo;
  articulo: string; // "245", "34 inc. 6"
  titulo: string;
  sintesis: string; // síntesis pedagógica fiel, no transcripción literal
}

export type CuerpoNormativo =
  // Argentina
  | "LCT"
  | "CCyCN"
  | "LT"
  | "LDC"
  | "CPCCN"
  | "CPPN"
  | "CPPTuc"
  | "CPPF"
  | "LE"
  // El Salvador
  | "CT"
  | "CC"
  | "CPCM"
  | "LPC"
  | "LTTTSV"
  | "LPEAT"
  | "LRDM"
  | "CPP"
  // Comunes
  | "CP"
  | "CN"
  | "CADH"
  // Cuerpos que agrega la cátedra (p. ej. un código procesal provincial o una ley especial).
  | (string & {});

export interface PruebaDocumental {
  id: string;
  titulo: string;
  ofrecidaPor: Parte | "comun";
  contenido: string;
}

export interface Testigo {
  id: string;
  nombre: string;
  edad: number;
  ocupacion: string;
  /** Concordancia de género en la interfaz («nerviosa», «segura»). Si falta, se deduce de la ocupación. */
  femenina?: boolean;
  ofrecidoPor: Parte;
  relacion: string; // vínculo con las partes
  /** Ficha cerrada: lo único que el testigo sabe. */
  sabe: string[];
  /** Lo que el testigo no sabe o no presenció: responde "no me consta". */
  noSabe: string[];
  actitud: string;
  /** Puntos de impugnación disponibles para la contraparte. */
  debilidades: string[];
  declaracionPrevia?: string;
}

export interface LadoCaso {
  nombre: string;
  rol: string; // "Parte actora (trabajadora)", "Parte demandante (trabajadora)", "Fiscalía"...
  pretension: string;
  teoria: string; // teoría del caso sugerida
  claves: string[]; // pistas pedagógicas
}

/** LitigARG: código procesal penal de un caso. CPPTuc: Tucumán (Ley 8.933). CPPF: Código Procesal Penal Federal (Ley 27.063, t.o. 2019). */
export type CodigoProcesalPenal = "CPPTuc" | "CPPF";

export interface Caso {
  id: string;
  fuero: Fuero;
  caratula: string;
  titulo: string;
  resumen: string;
  dificultad: 1 | 2 | 3;
  duracionMin: number;
  habilidades: Dimension[];
  partes: Record<Parte, LadoCaso>;
  hechos: string[];
  controvertidos: string[];
  prueba: PruebaDocumental[];
  testigos: Testigo[];
  normas: string[]; // ids de la base normativa
  origen: "curado" | "ia";
  /** LitigARG, penal: código procesal que rige el caso. Si falta, el de Tucumán (Ley 8.933). */
  codigoProcesal?: CodigoProcesalPenal;
  /** Dónde tramita, si no es la justicia provincial genérica: "Justicia Federal · Paraná". Se muestra en la carátula. */
  jurisdiccion?: string;
  /** LitigaSV, penal: quién decide. Por defecto, un Tribunal de Sentencia unipersonal; "jurado" para los delitos del art. 52 CPP (por ejemplo, lesiones). */
  tribunal?: "sentencia" | "jurado";
  /** Teoría del caso de cada parte en proposiciones fácticas. Si falta, se deriva de los controvertidos. */
  proposiciones?: Partial<Record<Parte, Proposicion[]>>;
}

/* ---------- Teoría del caso ---------- */

/** De dónde sale el respaldo de una proposición: un dato de la ficha de un testigo, una debilidad que admite o un documento. */
export interface FuenteProp {
  testigo?: string;
  /** Índice en la ficha "sabe" del testigo. */
  sabe?: number;
  /** Índice en las debilidades del testigo (la admite en el contraexamen o contrainterrogatorio). */
  debilidad?: number;
  documento?: string;
  /** Cómo se muestra en el mapa, breve. */
  dato: string;
}

/** Debilidad de un testigo propio que, admitida, deja expuesta la proposición. */
export interface RiesgoProp {
  testigo: string;
  debilidad: number;
  dato: string;
}

export interface NormaProp {
  id: string;
  porque: string;
}

export interface Proposicion {
  id: string;
  texto: string;
  /** Índice del hecho controvertido que disputa. */
  controvertido?: number;
  fuentes: FuenteProp[];
  riesgos: RiesgoProp[];
  normas: NormaProp[];
  /** Por qué importa, cuando no hay una norma que lo diga. */
  porque?: string;
  /** Calificación jurídica: se juega en el alegato final, no con testigos. */
  enAlegato?: boolean;
}

export type EstadoProposicion = "pendiente" | "acreditada" | "fragil" | "caida";

/** Lo que una intervención le hizo a una proposición. Se guarda en el acta junto con la intervención. */
export interface Toque {
  parte: Parte;
  prop: string;
  efecto: "produce" | "impugna" | "anuncia" | "alega";
  fuente?: number;
  riesgo?: number;
  nota: string;
}

/* ---------- Audiencia ---------- */

export type Paso =
  | { kind: "apertura" }
  | { kind: "alegato"; momento: "apertura" | "cierre"; parte: Parte }
  | {
      kind: "examen";
      testigoId: string;
      tipo: "directo" | "contra";
      examinador: Parte;
    }
  | { kind: "ultima_palabra" }
  | { kind: "veredicto" };

export type Hablante = "juez" | "A" | "B" | "testigo" | "sistema" | "mentor";

export interface Cita {
  texto: string;
  normaId: string | null;
  /** Si la cita es de jurisprudencia: id del fallo en el catálogo. */
  falloId?: string;
  estado: "verificada" | "fuera_de_base" | "no_pertinente";
}

/** Gesto del testigo antes de responder: la seña que delata que la pregunta tocó un punto sensible. */
export type TipoGesto = "cuello" | "desvia" | "duda" | "mira_abogado" | "acomoda" | "brazos";
export interface Gesto {
  tipo: TipoGesto;
  /** Acotación para el acta, en tercera persona: «Desvía la mirada antes de responder.». */
  texto: string;
}

export interface EntradaActa {
  id: string;
  hablante: Hablante;
  nombre: string;
  texto: string;
  tipo:
    | "apertura"
    | "alegato"
    | "pregunta"
    | "respuesta"
    | "objecion"
    | "resolucion"
    | "nota"
    | "veredicto";
  paso: number;
  motivo?: MotivoObjecion;
  haLugar?: boolean;
  citas?: Cita[];
  /** Análisis automático de la pregunta (solo preguntas). */
  forma?: "abierta" | "cerrada" | "sugestiva" | "compuesta";
  /** Valoración de la intervención de la persona usuaria, estilo análisis de ajedrez. */
  calidad?: Calidad;
  porque?: string;
  /** En una pregunta del rival: motivo de la objeción que la persona dejó pasar. */
  perdida?: MotivoObjecion;
  /** Métricas de exposición oral de un alegato. */
  oral?: MetricasOrales;
  /** Proposiciones fácticas que tocó esta intervención. */
  toques?: Toque[];
  /** En una respuesta: el gesto que hizo el testigo antes de contestar. */
  gesto?: Gesto;
  /** En una respuesta: cómo quedó el testigo después de contestar. */
  estado?: EstadoTestigo;
}

export type Calidad = "brillante" | "buena" | "imprecisa" | "error";

export interface MetricasOrales {
  segundos: number;
  limite: number;
  ppm: number | null;
  muletillas: string[];
  dictado: boolean;
}

/** Un movimiento de la balanza, expresado a favor de la parte usuaria. */
export interface Movimiento {
  id: string;
  paso: number;
  delta: number;
  texto: string;
}

export interface Plan {
  teoria: string;
  preguntas: Record<string, string[]>;
  /** Proposiciones reescritas con palabras propias (id -> texto). */
  proposiciones?: Record<string, string>;
}

export type EstadoTestigo = "sereno" | "seguro" | "nervioso" | "incómodo" | "a la defensiva" | "hostil";

export interface Medidores {
  /** -100 (favorece a B) a 100 (favorece a A). */
  conviccion: number;
  /** Credibilidad de la parte usuaria ante el tribunal, 0-100. */
  credibilidad: number;
  combo: number;
  xp: number;
}

export interface EstadisticasSesion {
  objecionesAcertadas: number;
  objecionesErradas: number;
  objecionesPerdidas: number;
  preguntasUsuario: number;
  sugestivasEnDirecto: number;
  abiertasEnContra: number;
  compuestas: number;
  objecionesRecibidasHaLugar: number;
  citasVerificadas: number;
  citasFueraDeBase: number;
}

export type Modo = "guiado" | "competencia";

export interface Sesion {
  id: string;
  casoId: string;
  parte: Parte;
  rivalId: string;
  juezId: string;
  modo: Modo;
  pasoIdx: number;
  preguntasEnPaso: number;
  acta: EntradaActa[];
  medidores: Medidores;
  stats: EstadisticasSesion;
  iniciada: number;
  finalizada?: number;
  evaluacion?: Evaluacion;
  motor?: "ia" | "demo";
  /** Quién escribió la evaluación y la sentencia (puede ser el demo aunque la audiencia haya sido con IA). */
  evaluacionMotor?: "ia" | "demo";
  /** "Cómo lo haría un experto" en el informe: versión mejorada de una intervención, por id de entrada del acta. */
  expertos?: Record<string, { mejor: string; porque: string }>;
  /** Pistas que la persona le pidió a la IA durante la audiencia. */
  pistas?: number;
  /** "escena": se practica una sola etapa del caso. */
  tipo?: "completa" | "escena";
  /** En una escena, índice del paso dentro de la audiencia completa. */
  escena?: number;
  plan?: Plan;
  registro?: Movimiento[];
  /** Pregunta de la contraparte en curso: si se recarga la sala, se retoma donde quedó en vez de repetirse. */
  preguntaPendiente?: PreguntaPendiente;
  /** Respuesta a una pregunta propia que se está mostrando por partes (objeción, resolución, respuesta). */
  respuestaPendiente?: RespuestaPendiente;
}

export interface RespuestaPendiente {
  paso: number;
  preguntaId: string;
  r: RespuestaPreguntaUsuario;
  /** objecion: la contraparte ya objetó; resolucion: el tribunal ya resolvió. */
  fase: "objecion" | "resolucion";
}

/**
 * Dónde quedó una pregunta de la contraparte. Cada fase se guarda junto con lo que la produjo,
 * así una recarga no repite intervenciones ni efectos sobre la balanza.
 */
export interface PreguntaPendiente {
  paso: number;
  numero: number;
  q: PreguntaRival;
  preguntaId: string;
  /** ventana: esperando la decisión; objecion: ya se objetó; resolucion: el tribunal ya resolvió; sin_objecion: se dejó pasar. */
  fase: "ventana" | "objecion" | "resolucion" | "sin_objecion";
  motivo?: MotivoObjecion | null;
}

export interface Evaluacion {
  sentencia: {
    resultado: "A" | "B" | "parcial";
    texto: string;
  };
  dimensiones: {
    id: Dimension;
    puntaje: number; // 1-5
    evidencia: string;
    mejora: string;
  }[];
  fortalezas: string[];
  aMejorar: string[];
  patrones: PatronId[];
  resumen: string;
}

export type PatronId =
  | "sugestivas_en_directo"
  | "no_objeta"
  | "objeciones_infundadas"
  | "contra_abierto"
  | "preguntas_compuestas"
  | "alegato_sin_prueba"
  | "no_cita_normas"
  | "citas_imprecisas"
  | "alegato_desordenado"
  | "pierde_control_testigo";

export interface ResumenSesion {
  id: string;
  casoId: string;
  caratula: string;
  fuero: Fuero;
  parte: Parte;
  rivalId: string;
  resultado: "victoria" | "derrota" | "empate";
  puntaje: number; // 0-100
  xp: number;
  eloAntes: number;
  eloDespues: number;
  fecha: number;
  tipo?: "completa" | "escena";
  escenaNombre?: string;
  /** Cómo quedó la teoría del caso al cerrar la audiencia (la ve la cátedra). */
  teoria?: { numero: number; texto: string; estado: EstadoProposicion; alegada: boolean }[];
  /** Puntaje del evaluador por dimensión (1 a 5), para el panorama del curso. */
  dimensiones?: Partial<Record<Dimension, number>>;
  /** Hábitos observados en la audiencia (los que aprenden los rivales), para los errores frecuentes del curso. */
  patrones?: PatronId[];
}
