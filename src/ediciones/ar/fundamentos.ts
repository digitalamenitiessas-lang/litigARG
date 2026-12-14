// Contenido de LitigARG (Argentina). La otra edición tiene su propio archivo en src/ediciones/sv/fundamentos.ts.
import { NORMAS_POR_ID, siglaCuerpo } from "./normas";
import type { CodigoProcesalPenal, Fuero, MotivoObjecion, Norma } from "../../lib/types";

/**
 * Fundamento normativo de cada motivo de objeción según la materia, con las normas de la
 * base verificada (normas.ts). Cuando el código no nombra el motivo, se dice: la objeción
 * se funda entonces en las reglas de la litigación oral.
 */
interface Regla {
  normas: string[];
  nota?: string;
}

const SIN_NORMA_CIVIL = "El CPCCN no nombra este motivo: se objeta como pregunta inadmisible, según las reglas de la litigación oral.";
const LABORAL = "En el proceso laboral nacional rige supletoriamente el CPCCN.";
const RELATO = "El código no nombra este motivo: el testigo relata lo que sabe o conoce del hecho (art. 285 CPP Tucumán)";

/** Penal: Código Procesal Penal de Tucumán (Ley 8.933), mientras la cátedra no elija otro código. */
const PENAL: Record<MotivoObjecion, Regla> = {
  sugestiva: { normas: ["CPPTuc-285"], nota: "Se admiten en el contraexamen y, con autorización del tribunal, ante el testigo hostil." },
  capciosa: { normas: ["CPPTuc-285"], nota: "El código la llama pregunta engañosa." },
  repetitiva: { normas: ["CPPTuc-285"] },
  compuesta: { normas: ["CPPTuc-285"], nota: "El código no nombra la pregunta compuesta: se objeta como ambigua." },
  hostigante: { normas: ["CPPTuc-273", "CPPTuc-285"], nota: "El código prohíbe las preguntas destinadas a coaccionar ilegítimamente al testigo." },
  impertinente: { normas: ["CPPTuc-273"], nota: "Quien preside impide las intervenciones impertinentes; la parte plantea la objeción indicando el motivo (art. 285 CPP Tucumán)." },
  conclusiva: { normas: ["CPPTuc-285"], nota: `${RELATO}; las conclusiones son del tribunal.` },
  especulativa: { normas: ["CPPTuc-285"], nota: `${RELATO}, no suposiciones.` },
};

/** Penal federal: Código Procesal Penal Federal (Ley 27.063, t.o. 2019), para los casos que lo declaran. */
const SIN_NOMBRE_CPPF = "El CPPF no nombra este motivo: se objeta la pregunta como inadmisible, indicando el motivo (art. 297 CPPF)";
const PENAL_CPPF: Record<MotivoObjecion, Regla> = {
  sugestiva: { normas: ["CPPF-297"], nota: "Se admiten en el contraexamen y, en el examen directo, solo si se autoriza el tratamiento del testigo hostil." },
  capciosa: { normas: ["CPPF-297"], nota: "El código la llama pregunta engañosa." },
  repetitiva: { normas: ["CPPF-297"] },
  compuesta: { normas: ["CPPF-297"], nota: "El código no nombra la pregunta compuesta: se objeta como ambigua." },
  hostigante: { normas: ["CPPF-290", "CPPF-297"], nota: "El código prohíbe las preguntas destinadas a coaccionar al testigo o perito." },
  impertinente: { normas: ["CPPF-290"], nota: "Quien preside impide las intervenciones impertinentes; la parte objeta indicando el motivo (art. 297 CPPF)." },
  conclusiva: { normas: ["CPPF-297"], nota: `${SIN_NOMBRE_CPPF}; las conclusiones son del tribunal.` },
  especulativa: { normas: ["CPPF-297"], nota: `${SIN_NOMBRE_CPPF}; el testigo declara sobre hechos, no sobre suposiciones.` },
};

const CIVIL: Record<MotivoObjecion, Regla> = {
  sugestiva: {
    normas: ["CPCCN-443"],
    nota: "El art. 443 CPCCN no distingue entre examen directo y contraexamen; el simulador sigue la práctica de la litigación oral, que admite sugestivas en el contraexamen.",
  },
  compuesta: { normas: ["CPCCN-443"] },
  hostigante: { normas: ["CPCCN-443"] },
  capciosa: { normas: [], nota: SIN_NORMA_CIVIL },
  impertinente: { normas: [], nota: SIN_NORMA_CIVIL },
  repetitiva: { normas: [], nota: SIN_NORMA_CIVIL },
  conclusiva: { normas: [], nota: SIN_NORMA_CIVIL },
  especulativa: { normas: [], nota: SIN_NORMA_CIVIL },
};

export interface Fundamento {
  normas: Norma[];
  nota?: string;
}

/** Normas que fundan la objeción por este motivo en esta materia. Recibe las normas del curso, si la cátedra las ajustó, y el código procesal penal del caso (por defecto, el de Tucumán). */
export function fundamentoObjecion(
  fuero: Fuero,
  motivo: MotivoObjecion,
  normasPorId: Record<string, Norma> = NORMAS_POR_ID,
  codigo: CodigoProcesalPenal = "CPPTuc",
): Fundamento {
  const regla = fuero === "penal" ? (codigo === "CPPF" ? PENAL_CPPF : PENAL)[motivo] : CIVIL[motivo];
  const normas = regla.normas.map((id) => normasPorId[id]).filter((x): x is Norma => Boolean(x));
  const nota = fuero === "laboral" ? [regla.nota, LABORAL].filter(Boolean).join(" ") : regla.nota;
  return { normas, nota };
}

/** "arts. 273 y 285 CPP Tucumán", "art. 443 CPCCN". */
export function citaCorta(normas: Norma[]): string {
  if (!normas.length) return "";
  const cuerpo = normas[0].cuerpo;
  const mismos = normas.every((x) => x.cuerpo === cuerpo);
  if (!mismos) return normas.map((x) => `art. ${x.articulo} ${siglaCuerpo(x.cuerpo)}`).join(" y ");
  const arts = normas.map((x) => x.articulo);
  return `${arts.length > 1 ? "arts." : "art."} ${arts.length > 1 ? `${arts.slice(0, -1).join(", ")} y ${arts.at(-1)}` : arts[0]} ${siglaCuerpo(cuerpo)}`;
}

/** Un ejemplo de pregunta objetable y cómo formularla bien. */
export interface EjemploObjecion {
  examen: "directo" | "contra";
  objetable: string;
  mejor: string;
  porque: string;
}

export const EJEMPLOS_OBJECION: Record<MotivoObjecion, EjemploObjecion> = {
  sugestiva: {
    examen: "directo",
    objetable: "Usted vio que el auto venía a exceso de velocidad, ¿verdad?",
    mejor: "¿Qué vio cuando el auto se acercó a la esquina?",
    porque: "En el directo la respuesta tiene que venir del testigo, no de quien pregunta.",
  },
  capciosa: {
    examen: "directo",
    objetable: "¿Desde cuándo la empresa dejó de pagarle las horas extra?",
    mejor: "¿Cómo le pagaban las horas extra?",
    porque: "La primera da por probado que dejaron de pagarle, que es justamente lo que se discute.",
  },
  impertinente: {
    examen: "directo",
    objetable: "¿De qué cuadro de fútbol es hincha?",
    mejor: "¿Dónde estaba usted la noche del 14 de marzo?",
    porque: "Toda pregunta tiene que servir para probar un hecho controvertido.",
  },
  repetitiva: {
    examen: "contra",
    objetable: "Ya respondió que no vio la patente. ¿Vio la patente?",
    mejor: "Usted estaba a veinte metros del auto, ¿correcto?",
    porque: "Volver sobre lo ya respondido no agrega prueba y le da al testigo otra oportunidad.",
  },
  conclusiva: {
    examen: "directo",
    objetable: "¿Cree usted que el despido fue injusto?",
    mejor: "¿Qué le dijo el gerente cuando le pidió que se retirara?",
    porque: "Calificar el despido le corresponde al tribunal; el testigo aporta los hechos.",
  },
  compuesta: {
    examen: "directo",
    objetable: "¿Qué hizo después y por qué se fue antes del cierre?",
    mejor: "¿Qué hizo después? (y luego) ¿Por qué se fue antes del cierre?",
    porque: "Una pregunta, una idea: si no, el testigo elige qué contestar.",
  },
  hostigante: {
    examen: "contra",
    objetable: "¡Usted está mintiendo! ¿Por qué no lo admite?",
    mejor: "En su declaración ante la policía dijo que no vio la patente, ¿correcto?",
    porque: "La contradicción se muestra con su declaración anterior, no discutiendo con el testigo.",
  },
  especulativa: {
    examen: "directo",
    objetable: "¿Qué habría pasado si el conductor frenaba a tiempo?",
    mejor: "¿A qué distancia estaba el auto cuando el conductor frenó?",
    porque: "El testigo declara sobre lo que percibió, no sobre lo que pudo haber pasado.",
  },
};
