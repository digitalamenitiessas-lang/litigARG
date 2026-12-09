// Contenido de LitigaSV (El Salvador). La otra edición tiene su propio archivo en src/ediciones/ar/jurisprudencia.ts.
import type { Fuero } from "../../lib/types";

/**
 * Jurisprudencia de referencia. Igual que la base normativa, cada entrada es una
 * síntesis pedagógica, no el texto del fallo. Las de base llegan sin verificar:
 * la cátedra las controla contra la fuente oficial y las marca como verificadas.
 */
export interface Fallo {
  id: string;
  /** Nombre con el que se lo cita en audiencia: por ejemplo, la referencia "Amparo 123-2015". */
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

/**
 * Resoluciones de la Corte Suprema de Justicia leídas en copias oficiales de la FGR o en vLex:
 * llegan sin verificar hasta que la cátedra las coteje en el Centro de Documentación Judicial.
 */
export const FALLOS: Fallo[] = [
  {
    id: "csj-705-cas-2007",
    nombreCorto: "705-CAS-2007",
    autos: "Casación penal contra una condena del Tribunal de Sentencia de Zacatecoluca",
    tribunal: "Sala de lo Penal, Corte Suprema de Justicia",
    fecha: "2011-03-30",
    fueros: ["penal"],
    normas: ["CPP-253", "CPP-254", "CPP-255", "CPP-179"],
    sumario:
      "Mostrarle fotografías del imputado a la testigo antes de la rueda, sin juez ni defensor, no anula por sí solo el reconocimiento, pero es una irregularidad que puede haberlo condicionado: el tribunal debe pronunciarse sobre su incidencia en el valor de esa prueba. Se casó por falta de fundamentación. Resuelta con el CPP de 1996: los artículos procesales que cita no coinciden con los actuales.",
    fuente: "https://escuela.fgr.gob.sv/wp-content/uploads/Leyes/Leyes-2/SENTENCIA-SALA-DE-LO-PENAL-2011.pdf",
    verificado: false,
    origen: "base",
  },
  {
    id: "csj-374-cas-2009",
    nombreCorto: "374-CAS-2009",
    autos: "Casación penal contra una absolución del Tribunal de Sentencia de La Unión",
    tribunal: "Sala de lo Penal, Corte Suprema de Justicia",
    fecha: "2013-01-09",
    fueros: ["penal"],
    normas: ["CP-27num2"],
    sumario:
      "La legítima defensa exige analizar sus tres requisitos frente a la prueba. El tribunal no valoró que, según los testigos, el propio imputado había iniciado actos que podían constituir una agresión, lo que incide en la provocación suficiente. Se casó por fundamentación insuficiente.",
    fuente: "https://sv.vlex.com/vid/435344242",
    verificado: false,
    origen: "base",
  },
  {
    id: "csj-118-cal-2019",
    nombreCorto: "118-CAL-2019",
    autos: "Casación laboral contra una sentencia de la Cámara Segunda de lo Laboral",
    tribunal: "Sala de lo Civil, Corte Suprema de Justicia",
    fecha: "2020-10-29",
    fueros: ["laboral"],
    normas: ["CT-50", "CT-394"],
    sumario:
      "La pérdida de confianza exige vincular los hechos imputados con las funciones del cargo de confianza. Si la excepción narra los hechos de forma genérica, sin precisar cuándo, cómo y dónde ocurrieron, no está razonada y no puede prosperar.",
    fuente: "https://sv.vlex.com/vid/sentencia-n-118-cal-862502391",
    verificado: false,
    origen: "base",
  },
  {
    id: "csj-135-cal-2021",
    nombreCorto: "135-CAL-2021",
    autos: "Casación laboral contra una sentencia de la Cámara Segunda de lo Laboral",
    tribunal: "Sala de lo Civil, Corte Suprema de Justicia",
    fecha: "2021-11-11",
    fueros: ["laboral"],
    normas: ["CT-394", "CT-55", "CT-420"],
    sumario:
      "Las causales del art. 50 CT opuestas recién durante el término de prueba son extemporáneas porque dejan al trabajador sin defensa. Al oponer causales justificativas, el patrono admite el despido. Se condenó a pagar indemnización, vacaciones y aguinaldo proporcionales y salarios caídos.",
    fuente: "https://sv.vlex.com/vid/sentencia-n-135-cal-901738301",
    verificado: false,
    origen: "base",
  },
];

export function fechaFallo(f: Pick<Fallo, "fecha">): string {
  const [a, m, d] = f.fecha.split("-");
  return d && m ? `${Number(d)}/${Number(m)}/${a}` : a;
}

export function etiquetaFallo(f: Fallo): string {
  return `"${f.nombreCorto}" (${f.tribunal.split(",")[0]}, ${f.fecha.slice(0, 4)})`;
}
