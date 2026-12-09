import { V, segun } from "./edicion";
import { NORMAS, etiquetaNorma } from "./normas";
import type { Dimension, Fuero, MotivoObjecion, Norma } from "./types";

/** Qué ejercicio de Entrenamiento conviene para cada dimensión floja (las que tienen uno). */
export const DRILL_DE: Partial<Record<Dimension, { href: string; nombre: string }>> = {
  objeciones: { href: "/entrenamiento?drill=relampago", nombre: "Objeción relámpago" },
  directo: { href: "/entrenamiento?drill=forma", nombre: "Abierta o cerrada" },
  contra: { href: "/entrenamiento?drill=forma", nombre: "Abierta o cerrada" },
  fundamentacion: { href: "/entrenamiento?drill=norma", nombre: "Norma exacta" },
};

export interface ItemRelampago {
  /** Materia del ejemplo: decide qué norma funda la objeción en la explicación. */
  fuero: Fuero;
  contexto: "directo" | "contra";
  pregunta: string;
  correcta: MotivoObjecion | null;
  explicacion: string;
}

export const RELAMPAGO: ItemRelampago[] = [
  { fuero: "civil", contexto: "directo", pregunta: "¿No es cierto que el semáforo estaba en rojo?", correcta: "sugestiva", explicacion: "Sugiere la respuesta a su propio testigo: vedada en el directo." },
  { fuero: "civil", contexto: "directo", pregunta: "¿Qué vio cuando llegó a la esquina?", correcta: null, explicacion: "Abierta: deja que el testigo relate. Correcta." },
  { fuero: "laboral", contexto: "directo", pregunta: segun("¿Desde cuándo su empleador dejó de pagarle en negro?", "¿Desde cuándo su patrono dejó de pagarle las horas extra?"), correcta: "capciosa", explicacion: segun("Da por probado que le pagaban en negro, un hecho controvertido.", "Da por probado que dejó de pagarle, un hecho controvertido.") },
  { fuero: "laboral", contexto: "directo", pregunta: "¿Qué hizo después y por qué se fue antes del cierre?", correcta: "compuesta", explicacion: "Son dos preguntas en una." },
  { fuero: "laboral", contexto: "directo", pregunta: "¿Qué opina usted sobre si el despido fue justo?", correcta: "conclusiva", explicacion: "Pide una conclusión jurídica que corresponde al tribunal." },
  { fuero: "civil", contexto: "directo", pregunta: segun("¿Qué habría pasado si el conductor hubiera frenado a tiempo?", "¿Qué habría pasado si el motorista hubiera frenado a tiempo?"), correcta: "especulativa", explicacion: "Pide imaginar un hecho que no ocurrió." },
  { fuero: "penal", contexto: "directo", pregunta: "Describa el lugar donde ocurrió el hecho.", correcta: null, explicacion: "Abierta y pertinente. Correcta." },
  { fuero: "laboral", contexto: "directo", pregunta: segun("¿De qué cuadro de fútbol es hincha?", "¿De qué equipo de fútbol es aficionado?"), correcta: "impertinente", explicacion: "No tiene relación con los hechos controvertidos." },
  { fuero: "laboral", contexto: "directo", pregunta: "¿Cómo sabe la hora exacta en que llegó?", correcta: null, explicacion: "Abierta: acredita la fuente del conocimiento del testigo." },
  { fuero: "penal", contexto: "directo", pregunta: "Usted estaba muy asustada, ¿verdad?", correcta: "sugestiva", explicacion: "La coletilla '¿verdad?' sugiere la respuesta." },
  { fuero: "laboral", contexto: "directo", pregunta: "Ya nos dijo que llegó a las ocho. ¿A qué hora llegó?", correcta: "repetitiva", explicacion: "La pregunta ya fue formulada y respondida." },
  { fuero: "civil", contexto: "directo", pregunta: segun("¿A qué distancia estaba usted del auto?", "¿A qué distancia estaba usted del carro?"), correcta: null, explicacion: "Pregunta neutra sobre un dato concreto. Correcta." },
  { fuero: "civil", contexto: "contra", pregunta: "Usted estaba a diez metros, ¿correcto?", correcta: null, explicacion: `Sugestiva, pero en ${V.contraexamen} está permitida.` },
  { fuero: "laboral", contexto: "contra", pregunta: "¿Es cierto que tiene un juicio contra la empresa y que además la detesta?", correcta: "compuesta", explicacion: "Dos afirmaciones en una sola pregunta." },
  { fuero: "penal", contexto: "contra", pregunta: "¡Usted está mintiendo descaradamente! ¿Por qué no lo admite?", correcta: "hostigante", explicacion: "Discute con el testigo y lo agrede en lugar de preguntar." },
  { fuero: "penal", contexto: "contra", pregunta: segun("Usted no tenía puestos los anteojos, ¿cierto?", "Usted no tenía puestos los lentes, ¿cierto?"), correcta: null, explicacion: `Cerrada y sugestiva: técnica correcta de ${V.contraexamen}.` },
  { fuero: "penal", contexto: "contra", pregunta: "¿Qué cree que pensaba el imputado en ese momento?", correcta: "especulativa", explicacion: "El testigo no puede conocer lo que pensaba otra persona." },
  { fuero: "penal", contexto: "contra", pregunta: "¿Por qué le robó la billetera a su vecino el año pasado?", correcta: "capciosa", explicacion: "Afirma como cierto un hecho sin ningún respaldo en la causa." },
  { fuero: "laboral", contexto: "contra", pregunta: "Usted trabaja hoy para la demandada, ¿no es así?", correcta: null, explicacion: `Expone el interés del testigo. Correcta en ${V.contraexamen}.` },
  { fuero: "civil", contexto: "contra", pregunta: segun("En su opinión, ¿el conductor fue negligente?", "En su opinión, ¿el motorista fue negligente?"), correcta: "conclusiva", explicacion: "La negligencia es una calificación jurídica que hace el tribunal." },
  { fuero: "civil", contexto: "contra", pregunta: segun("Ya respondió que no vio la patente. ¿Vio la patente?", "Ya respondió que no vio la placa. ¿Vio la placa?"), correcta: "repetitiva", explicacion: "Pregunta ya formulada y respondida." },
  { fuero: "penal", contexto: "contra", pregunta: "¿Qué marca de cerveza vende el bar los domingos?", correcta: "impertinente", explicacion: "Nada tiene que ver con los hechos controvertidos." },
  { fuero: "civil", contexto: "contra", pregunta: "Usted miraba el celular cuando escuchó la frenada, ¿cierto?", correcta: null, explicacion: `Cerrada, corta y sobre una debilidad: ${V.contraexamen} de manual.` },
  { fuero: "penal", contexto: "contra", pregunta: "Si hubiera estado más cerca, ¿lo habría reconocido?", correcta: "especulativa", explicacion: "Pide suponer una situación que no existió." },
];

export interface ItemForma {
  pregunta: string;
  correcta: "abierta" | "cerrada" | "sugestiva";
  explicacion: string;
}

export const FORMAS: ItemForma[] = [
  { pregunta: "¿Qué hizo al salir del trabajo?", correcta: "abierta", explicacion: "Empieza con 'qué' y deja relatar." },
  { pregunta: "¿Salió del trabajo a las seis?", correcta: "cerrada", explicacion: "Se responde por sí o por no, pero no sugiere cuál." },
  { pregunta: "Usted salió del trabajo a las seis, ¿no es cierto?", correcta: "sugestiva", explicacion: "Afirma y pide confirmación." },
  { pregunta: "Describa al hombre que vio.", correcta: "abierta", explicacion: "Pide un relato libre." },
  { pregunta: "¿El hombre era alto?", correcta: "cerrada", explicacion: "Sí o no, sin inducir la respuesta." },
  { pregunta: "El hombre era alto, ¿verdad?", correcta: "sugestiva", explicacion: "La respuesta está en la pregunta." },
  { pregunta: "¿Cómo se enteró del despido?", correcta: "abierta", explicacion: "Empieza con 'cómo'." },
  { pregunta: segun("¿Recibió la carta documento?", "¿Recibió la carta de despido?"), correcta: "cerrada", explicacion: "Sí o no." },
  { pregunta: segun("¿No es verdad que recibió la carta documento el lunes?", "¿No es verdad que recibió la carta de despido el lunes?"), correcta: "sugestiva", explicacion: "'¿No es verdad que…?' sugiere la respuesta." },
  { pregunta: "¿Dónde estaba parada cuando cayó la señora?", correcta: "abierta", explicacion: "Empieza con 'dónde'." },
  { pregunta: "¿Había un cartel de piso mojado?", correcta: "cerrada", explicacion: "Sí o no." },
  { pregunta: "No había ningún cartel, ¿correcto?", correcta: "sugestiva", explicacion: "Afirma el hecho y pide confirmación." },
  { pregunta: "¿Qué pasó después del golpe?", correcta: "abierta", explicacion: "Deja que el testigo cuente la secuencia." },
  { pregunta: "¿Llamó a la policía?", correcta: "cerrada", explicacion: "Sí o no." },
  { pregunta: "Usted llamó enseguida a la policía, ¿cierto?", correcta: "sugestiva", explicacion: "La coletilla '¿cierto?' sugiere la respuesta." },
  { pregunta: "Cuéntenos cómo era la iluminación de la parada.", correcta: "abierta", explicacion: "Pide una descripción libre." },
];

export interface ItemNorma {
  enunciado: string;
  opciones: string[];
  correcta: string;
  explicacion: string;
}

function mezclar<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Preguntas generadas desde la base normativa verificada. */
export function itemsNorma(n = 10, base: Norma[] = NORMAS): ItemNorma[] {
  return mezclar(base)
    .slice(0, n)
    .map((norma) => {
      const mismos = base.filter((x) => x.id !== norma.id && x.cuerpo === norma.cuerpo);
      const otros = base.filter((x) => x.id !== norma.id && x.cuerpo !== norma.cuerpo);
      const distractores = mezclar(mismos.length >= 3 ? mismos : [...mismos, ...otros]).slice(0, 3);
      const correcta = etiquetaNorma(norma);
      const primera = norma.sintesis.split(/(?<=\.)\s/)[0];
      return {
        enunciado: primera,
        opciones: mezclar([correcta, ...distractores.map(etiquetaNorma)]),
        correcta,
        explicacion: `${correcta}: ${norma.titulo}.`,
      };
    });
}

export { mezclar };
