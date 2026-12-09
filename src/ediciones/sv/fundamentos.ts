// Contenido de LitigaSV (El Salvador). La otra edición tiene su propio archivo en src/ediciones/ar/fundamentos.ts.
import { NORMAS_POR_ID, siglaCuerpo } from "./normas";
import type { Fuero, MotivoObjecion, Norma } from "../../lib/types";

/**
 * Fundamento normativo de cada motivo de objeción según la materia, con las normas de la
 * base verificada (normas.ts). Cuando el código no nombra el motivo, se dice: la objeción
 * se funda entonces en la regla general y en la práctica de litigación.
 */
interface Regla {
  normas: string[];
  nota?: string;
}

const CPP_GENERAL = "El Código Procesal Penal no nombra este motivo: se objeta con la regla general de objeción oportuna y específica.";
const LABORAL = "En lo laboral rige supletoriamente el Código Procesal Civil y Mercantil (arts. 602 CT y 20 CPCM).";

const PENAL: Record<MotivoObjecion, Regla> = {
  sugestiva: { normas: ["CPP-209"] },
  capciosa: { normas: ["CPP-209"] },
  impertinente: { normas: ["CPP-209"] },
  hostigante: { normas: ["CPP-209", "CPP-210"] },
  conclusiva: { normas: ["CPP-210"], nota: "El testigo declara sobre hechos que conoce personalmente; las conclusiones son del tribunal." },
  especulativa: { normas: ["CPP-210"], nota: "El testigo declara sobre hechos que conoce personalmente, no sobre suposiciones." },
  repetitiva: { normas: ["CPP-210"], nota: CPP_GENERAL },
  compuesta: { normas: ["CPP-210"], nota: CPP_GENERAL },
};

const CIVIL: Record<MotivoObjecion, Regla> = {
  sugestiva: { normas: ["CPCM-348", "CPCM-408"], nota: "En el contrainterrogatorio se permiten (art. 367 CPCM)." },
  capciosa: { normas: ["CPCM-408"] },
  impertinente: { normas: ["CPCM-408"] },
  repetitiva: { normas: ["CPCM-408"] },
  compuesta: { normas: ["CPCM-408"] },
  especulativa: { normas: ["CPCM-366", "CPCM-408"] },
  conclusiva: { normas: ["CPCM-366"], nota: "El testigo no puede emitir opiniones; el art. 408 CPCM enumera los motivos «entre otros»." },
  hostigante: { normas: ["CPCM-348"], nota: "Las preguntas no pueden llevar valoraciones, calificaciones ni comentarios." },
};

export interface Fundamento {
  normas: Norma[];
  nota?: string;
}

/** Normas que fundan la objeción por este motivo en esta materia. Recibe las normas del curso, si la cátedra las ajustó. */
export function fundamentoObjecion(fuero: Fuero, motivo: MotivoObjecion, normasPorId: Record<string, Norma> = NORMAS_POR_ID): Fundamento {
  const regla = fuero === "penal" ? PENAL[motivo] : CIVIL[motivo];
  const normas = regla.normas.map((id) => normasPorId[id]).filter((x): x is Norma => Boolean(x));
  const nota = fuero === "laboral" ? [regla.nota, LABORAL].filter(Boolean).join(" ") : regla.nota;
  return { normas, nota };
}

/** "arts. 209 y 210 CPP", "art. 408 CPCM". */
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
    objetable: "Usted vio que el carro venía a exceso de velocidad, ¿verdad?",
    mejor: "¿Qué vio cuando el carro se acercó a la esquina?",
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
    objetable: "¿De qué equipo de fútbol es aficionado?",
    mejor: "¿Dónde estaba usted la noche del 14 de marzo?",
    porque: "Toda pregunta tiene que servir para probar un hecho controvertido.",
  },
  repetitiva: {
    examen: "contra",
    objetable: "Ya respondió que no vio la placa. ¿Vio la placa?",
    mejor: "Usted estaba a veinte metros del vehículo, ¿correcto?",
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
    mejor: "En su declaración ante la policía dijo que no vio la placa, ¿correcto?",
    porque: "La contradicción se muestra con su declaración anterior, no discutiendo con el testigo.",
  },
  especulativa: {
    examen: "directo",
    objetable: "¿Qué habría pasado si el motorista frenaba a tiempo?",
    mejor: "¿A qué distancia estaba el vehículo cuando el motorista frenó?",
    porque: "El testigo declara sobre lo que percibió, no sobre lo que pudo haber pasado.",
  },
};
