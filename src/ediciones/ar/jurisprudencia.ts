// Contenido de LitigARG (Argentina). La otra edición tiene su propio archivo en src/ediciones/sv/jurisprudencia.ts.
import type { Fuero } from "../../lib/types";

/**
 * Jurisprudencia de referencia. Igual que la base normativa, cada entrada es una
 * síntesis pedagógica, no el texto del fallo. Las de base llegan sin verificar:
 * la cátedra las controla contra la fuente oficial y las marca como verificadas.
 */
export interface Fallo {
  id: string;
  /** Nombre con el que se lo cita en audiencia: "Vizzoti", "Benítez". */
  nombreCorto: string;
  autos: string;
  tribunal: string;
  /** AAAA-MM-DD */
  fecha: string;
  fueros: Fuero[];
  /** Ids de la base normativa con las que se vincula. Así se asocia a los casos. */
  normas: string[];
  /** Casos a los que la cátedra lo asignó expresamente. */
  casos?: string[];
  sumario: string;
  fuente?: string;
  verificado: boolean;
  origen: "base" | "catedra";
}

const CSJN = "Corte Suprema de Justicia de la Nación";
const FUENTE_CSJN = "https://sjconsulta.csjn.gov.ar";

export const FALLOS: Fallo[] = [
  {
    id: "vizzoti",
    nombreCorto: "Vizzoti",
    autos: "Vizzoti, Carlos Alberto c/ AMSA S.A. s/ despido",
    tribunal: CSJN,
    fecha: "2004-09-14",
    fueros: ["laboral"],
    normas: ["LCT-245"],
    sumario:
      "El tope de la base de cálculo de la indemnización por antigüedad del art. 245 LCT es inconstitucional cuando reduce la mejor remuneración mensual, normal y habitual en más de un 33%. En ese caso, la base no puede ser inferior al 67% de esa remuneración.",
    fuente: FUENTE_CSJN,
    verificado: false,
    origen: "base",
  },
  {
    id: "santa-coloma",
    nombreCorto: "Santa Coloma",
    autos: "Santa Coloma, Luis F. y otros c/ Empresa Ferrocarriles Argentinos",
    tribunal: CSJN,
    fecha: "1986-08-05",
    fueros: ["civil"],
    normas: ["CCyCN-1716", "CCyCN-1738", "CCyCN-1741"],
    sumario:
      "El principio de no dañar a otro (alterum non laedere) tiene raíz constitucional en el art. 19 CN. La reparación debe ser integral: una indemnización simbólica o meramente formal no repara el daño.",
    fuente: FUENTE_CSJN,
    verificado: false,
    origen: "base",
  },
  {
    id: "valdez-plenario",
    nombreCorto: "Valdez",
    autos: "Valdez, Estanislao F. c/ El Puente S.A.T. y otro (plenario)",
    tribunal: "Cámara Nacional de Apelaciones en lo Civil, en pleno",
    fecha: "1994-11-10",
    fueros: ["civil"],
    normas: ["CCyCN-1757", "CCyCN-1769"],
    sumario:
      "En la colisión de automotores en movimiento, la responsabilidad se rige por el factor objetivo del riesgo creado y no por la culpa. Los riesgos de ambos vehículos no se neutralizan: cada dueño o guardián responde por el daño causado con su vehículo, salvo que acredite una eximente. Hoy, arts. 1757 y 1769 CCyCN.",
    verificado: false,
    origen: "base",
  },
  {
    id: "mosca",
    nombreCorto: "Mosca",
    autos: "Mosca, Hugo Arnaldo c/ Provincia de Buenos Aires y otros s/ daños y perjuicios",
    tribunal: CSJN,
    fecha: "2007-03-06",
    fueros: ["civil"],
    normas: ["CN-42", "LDC-5"],
    sumario:
      "Quien organiza un espectáculo masivo asume una obligación de seguridad frente a los asistentes y a quienes se encuentran en las inmediaciones. Esa obligación se integra con el derecho a la seguridad del art. 42 CN.",
    fuente: FUENTE_CSJN,
    verificado: false,
    origen: "base",
  },
  {
    id: "ledesma-metrovias",
    nombreCorto: "Ledesma",
    autos: "Ledesma, María Leonor c/ Metrovías S.A.",
    tribunal: CSJN,
    fecha: "2008-04-22",
    fueros: ["civil"],
    normas: ["CN-42", "LDC-5", "CCyCN-1094"],
    sumario:
      "La obligación de seguridad del prestador de un servicio frente a la persona usuaria debe interpretarse a la luz del art. 42 CN: quien presta el servicio debe garantizar que la persona llegue indemne, y las eximentes se interpretan con criterio restrictivo.",
    fuente: FUENTE_CSJN,
    verificado: false,
    origen: "base",
  },
  {
    id: "tarifeno",
    nombreCorto: "Tarifeño",
    autos: "Tarifeño, Francisco s/ encubrimiento en concurso ideal con abuso de autoridad",
    tribunal: CSJN,
    fecha: "1989-12-29",
    fueros: ["penal"],
    normas: ["CN-18"],
    sumario:
      "Si en el debate el fiscal pide la absolución, el tribunal no puede condenar: faltaría la acusación, una de las formas sustanciales del juicio (acusación, defensa, prueba y sentencia) que garantiza el art. 18 CN.",
    fuente: FUENTE_CSJN,
    verificado: false,
    origen: "base",
  },
  {
    id: "benitez",
    nombreCorto: "Benítez",
    autos: "Benítez, Aníbal Leonel s/ lesiones graves",
    tribunal: CSJN,
    fecha: "2006-12-12",
    fueros: ["penal"],
    normas: ["CN-18", "CADH-82"],
    sumario:
      "No puede fundarse una condena en declaraciones de testigos de cargo que la defensa no tuvo oportunidad de interrogar. El derecho de controlar la prueba de cargo integra la defensa en juicio (art. 18 CN y art. 8.2.f CADH).",
    fuente: FUENTE_CSJN,
    verificado: false,
    origen: "base",
  },
  {
    id: "casal",
    nombreCorto: "Casal",
    autos: "Casal, Matías Eugenio y otro s/ robo simple en grado de tentativa",
    tribunal: CSJN,
    fecha: "2005-09-20",
    fueros: ["penal"],
    normas: ["CADH-82", "CP-164"],
    sumario:
      "El recurso de casación debe permitir una revisión amplia de la sentencia condenatoria, que abarque los hechos y la valoración de la prueba en todo lo que no dependa de la inmediación (máximo esfuerzo de revisión). Así se cumple la garantía del doble conforme (art. 8.2.h CADH).",
    fuente: FUENTE_CSJN,
    verificado: false,
    origen: "base",
  },
  {
    id: "fernandez-prieto-tumbeiro",
    nombreCorto: "Fernández Prieto y Tumbeiro",
    autos: "Caso Fernández Prieto y Tumbeiro vs. Argentina",
    tribunal: "Corte Interamericana de Derechos Humanos",
    fecha: "2020-09-01",
    fueros: ["penal"],
    normas: ["CPPF-138", "CN-18"],
    casos: ["romero-ruta12"],
    sumario:
      "Una requisa o detención sin orden judicial no puede fundarse en fórmulas vagas como la «actitud sospechosa» o el nerviosismo: hacen falta circunstancias objetivas y verificables, expresadas en el acta. La Corte IDH declaró la responsabilidad de Argentina por requisas y detenciones arbitrarias basadas en esas fórmulas.",
    fuente: "https://www.corteidh.or.cr/casos_sentencias.cfm",
    verificado: false,
    origen: "base",
  },
];

export function fechaFallo(f: Pick<Fallo, "fecha">): string {
  const [a, m, d] = f.fecha.split("-");
  return d && m ? `${Number(d)}/${Number(m)}/${a}` : a;
}

export function etiquetaFallo(f: Fallo): string {
  const sigla = f.tribunal === CSJN ? "CSJN" : f.tribunal === "Corte Interamericana de Derechos Humanos" ? "Corte IDH" : f.tribunal;
  return `"${f.nombreCorto}" (${sigla}, ${f.fecha.slice(0, 4)})`;
}
