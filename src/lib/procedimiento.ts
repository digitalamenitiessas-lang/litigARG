import type { Caso, MotivoObjecion, Parte, Paso } from "./types";
import { FUEROS } from "./casos";
import { ES_SV, V, mayuscula, segun } from "./edicion";

/**
 * Máquina de estados de la audiencia. El orden de las etapas lo fija el
 * código, no el modelo de lenguaje: los NPC solo actúan dentro de cada paso.
 */
export function construirPasos(caso: Caso): Paso[] {
  const pasos: Paso[] = [{ kind: "apertura" }];
  pasos.push({ kind: "alegato", momento: "apertura", parte: "A" });
  pasos.push({ kind: "alegato", momento: "apertura", parte: "B" });
  for (const parte of ["A", "B"] as Parte[]) {
    const otra: Parte = parte === "A" ? "B" : "A";
    for (const t of caso.testigos.filter((x) => x.ofrecidoPor === parte)) {
      pasos.push({ kind: "examen", testigoId: t.id, tipo: "directo", examinador: parte });
      pasos.push({ kind: "examen", testigoId: t.id, tipo: "contra", examinador: otra });
    }
  }
  pasos.push({ kind: "alegato", momento: "cierre", parte: "A" });
  pasos.push({ kind: "alegato", momento: "cierre", parte: "B" });
  if (caso.fuero === "penal") pasos.push({ kind: "ultima_palabra" });
  pasos.push({ kind: "veredicto" });
  return pasos;
}

export type Etapa = "apertura" | "alegatos" | "prueba" | "cierre" | "resolucion";

export function etapaDe(paso: Paso): Etapa {
  switch (paso.kind) {
    case "apertura":
      return "apertura";
    case "alegato":
      return paso.momento === "apertura" ? "alegatos" : "cierre";
    case "examen":
      return "prueba";
    case "ultima_palabra":
    case "veredicto":
      return "resolucion";
  }
}

/** Nombre de la decisión final. Argentina: veredicto en penal, sentencia en el resto. El Salvador: fallo del Tribunal de Sentencia, veredicto del jurado o sentencia. */
export function nombreResolucion(caso: Pick<Caso, "fuero" | "tribunal"> | undefined, fuero?: Caso["fuero"]): string {
  if ((caso?.fuero ?? fuero) !== "penal") return "Sentencia";
  if (!ES_SV) return "Veredicto";
  return caso?.tribunal === "jurado" ? "Veredicto" : "Fallo";
}

/** Tribunal que conoce del caso, como se lo nombra en El Salvador. En Argentina la interfaz no lo muestra: devuelve "". */
export function tribunalDe(caso: Pick<Caso, "fuero" | "tribunal">): string {
  if (!ES_SV) return "";
  if (caso.fuero === "laboral") return "Juzgado de lo Laboral";
  if (caso.fuero === "civil") return "Juzgado de lo Civil y Mercantil";
  return caso.tribunal === "jurado" ? "Tribunal del Jurado" : "Tribunal de Sentencia";
}

/** Qué adapta la simulación respecto del procedimiento vigente, o qué regla propia tiene el código del caso. Se muestra al preparar el caso y se le informa a la IA. En Argentina, solo los casos del Código Procesal Penal Federal tienen nota. */
export function notaProcesal(caso: Pick<Caso, "fuero" | "tribunal" | "codigoProcesal">): string {
  if (!ES_SV)
    return caso.fuero === "penal" && caso.codigoProcesal === "CPPF"
      ? "Código Procesal Penal Federal (sistema acusatorio): la prueba vale si se produce en la audiencia; las actas de la investigación no reemplazan al testigo (art. 289). Los jueces no preguntan: solo piden aclaraciones (art. 297). En la discusión final hay réplica y la última palabra es de la defensa (art. 302)."
      : "";
  if (caso.fuero === "laboral")
    return "Adaptación didáctica: en el proceso laboral salvadoreño el juez conduce el interrogatorio de los testigos y cada parte puede hacer hasta tres preguntas por punto (art. 410 CT). Esta audiencia usa el interrogatorio directo y el contrainterrogatorio del CPCM, con alegatos orales, para entrenar la litigación.";
  if (caso.fuero === "civil")
    return "La audiencia probatoria empieza con la lectura de lo fijado en la audiencia preparatoria; el CPCM no regula un alegato inicial (art. 402 CPCM). La simulación lo incluye como práctica didáctica.";
  return caso.tribunal === "jurado"
    ? "Tribunal del jurado: cinco jurados deciden por íntima convicción, sin expresar sus razones (arts. 52 y 412 CPP). Preside un juez de sentencia."
    : "Tribunal de sentencia unipersonal: un juez dirige la vista pública y pronuncia el fallo (arts. 53 y 396 CPP).";
}

export function etapas(caso: Caso): { id: Etapa; nombre: string }[] {
  const penal = caso.fuero === "penal";
  return [
    { id: "apertura", nombre: penal ? segun("Apertura del debate", "Apertura de la vista pública") : "Apertura" },
    { id: "alegatos", nombre: penal && !ES_SV ? "Alegatos de apertura" : "Alegatos iniciales" },
    { id: "prueba", nombre: penal ? segun("Producción de prueba", "Recepción de prueba") : "Prueba testimonial" },
    { id: "cierre", nombre: penal && !ES_SV ? "Alegatos de clausura" : "Alegatos finales" },
    { id: "resolucion", nombre: nombreResolucion(caso) },
  ];
}

/** Quién actúa en el paso. */
export function actorDe(paso: Paso): Parte | "juez" | "imputado" {
  switch (paso.kind) {
    case "apertura":
    case "veredicto":
      return "juez";
    case "alegato":
      return paso.parte;
    case "examen":
      return paso.examinador;
    case "ultima_palabra":
      return "imputado";
  }
}

export function nombreParte(caso: Caso, parte: Parte): string {
  return FUEROS[caso.fuero].partes[parte];
}

export function describirPaso(caso: Caso, paso: Paso): string {
  switch (paso.kind) {
    case "apertura":
      return "El tribunal abre la audiencia";
    case "alegato": {
      const quien = nombreParte(caso, paso.parte);
      return paso.momento === "apertura" ? `Alegato inicial · ${quien}` : `Alegato final · ${quien}`;
    }
    case "examen": {
      const t = caso.testigos.find((x) => x.id === paso.testigoId);
      const tipo = mayuscula(paso.tipo === "directo" ? V.examenDirecto : V.contraexamen);
      return `${tipo} de ${t?.nombre ?? "testigo"} · ${nombreParte(caso, paso.examinador)}`;
    }
    case "ultima_palabra":
      return "Última palabra del imputado";
    case "veredicto":
      return ES_SV && caso.tribunal === "jurado" ? "Veredicto del jurado" : nombreResolucion(caso);
  }
}

/** Explicación breve para el modo guiado: qué se hace en este paso. */
export function guiaPaso(caso: Caso, paso: Paso, parteUsuario: Parte): string {
  const propio = paso.kind !== "apertura" && paso.kind !== "veredicto" && paso.kind !== "ultima_palabra" && actorDe(paso) === parteUsuario;
  switch (paso.kind) {
    case "apertura":
      return "El tribunal verifica la presencia de las partes y declara abierta la audiencia.";
    case "alegato":
      if (paso.momento === "apertura")
        return propio
          ? "Presentá tu teoría del caso: qué pasó, qué vas a probar y con qué prueba, y qué le vas a pedir al tribunal. Breve y concreto: todavía no argumentás, anunciás."
          : "La contraparte presenta su teoría del caso. Escuchá qué promete probar: en el cierre vas a poder marcar lo que no cumplió.";
      return propio
        ? "Ahora sí argumentás: conectá la prueba producida con los hechos controvertidos y con el derecho aplicable. Citá testimonios concretos y cerrá con un pedido claro."
        : "La contraparte alega. Fijate si usa prueba que realmente se produjo.";
    case "examen": {
      const directo = paso.tipo === "directo";
      if (propio)
        return directo
          ? `${mayuscula(V.examenDirecto)} de tu testigo: usá preguntas abiertas (qué, cómo, cuándo, dónde, describa). Las preguntas sugestivas están vedadas y la contraparte puede objetarlas.`
          : `${mayuscula(V.contraexamen)}: preguntas cerradas y cortas, una idea por pregunta, sobre puntos que debiliten al testigo. No le pidas que explique: controlalo.`;
      return directo
        ? "La contraparte examina a su testigo. Si hace una pregunta sugestiva o indebida, objetá antes de que el testigo conteste."
        : `La contraparte ${V.contraexamina} a tu testigo. Las sugestivas están permitidas en ${V.contraexamen}, pero no las capciosas, compuestas u hostigantes.`;
    }
    case "ultima_palabra":
      return segun("Antes del veredicto, el imputado puede decir unas palabras finales.", "Antes de cerrar el debate, el juez le pregunta al imputado si tiene algo más que decir (art. 391 CPP).");
    case "veredicto":
      if (caso.fuero !== "penal") return "El tribunal dicta sentencia.";
      if (!ES_SV) return "El tribunal delibera y dicta su veredicto.";
      return caso.tribunal === "jurado"
        ? "El jurado delibera en secreto y decide por íntima convicción. Su presidente lee el veredicto: culpable o inocente, con al menos tres votos de cinco (art. 412 CPP)."
        : "El juez delibera y pronuncia el fallo de forma oral; la sentencia escrita se entrega después (art. 396 CPP).";
  }
}

export const LIMITE_PREGUNTAS = { directo: 6, contra: 5 } as const;
export const PREGUNTAS_RIVAL = { directo: 4, contra: 3 } as const;

export const MOTIVOS: Record<MotivoObjecion, { nombre: string; definicion: string }> = {
  sugestiva: {
    nombre: "Sugestiva",
    definicion: segun(
      "La pregunta sugiere la respuesta. Vedada en examen directo; admitida en contraexamen.",
      "La pregunta sugiere la respuesta. Prohibida en el interrogatorio directo, salvo con un testigo hostil; admitida en el contrainterrogatorio.",
    ),
  },
  capciosa: {
    nombre: "Capciosa",
    definicion: "Induce a error o da por probado un hecho que no lo está.",
  },
  impertinente: {
    nombre: "Impertinente",
    definicion: "No se relaciona con los hechos controvertidos.",
  },
  repetitiva: {
    nombre: "Repetitiva",
    definicion: "Ya fue preguntada y respondida.",
  },
  conclusiva: {
    nombre: "Conclusiva u opinión",
    definicion: "Pide al testigo una conclusión u opinión que corresponde al tribunal o a un perito.",
  },
  compuesta: {
    nombre: "Compuesta",
    definicion: "Contiene más de una pregunta a la vez.",
  },
  hostigante: {
    nombre: "Hostigante o argumentativa",
    definicion: "Discute con el testigo, lo presiona o lo agrede en lugar de preguntar.",
  },
  especulativa: {
    nombre: "Especulativa",
    definicion: "Pide al testigo suponer o imaginar hechos que no percibió.",
  },
};

export const MOTIVOS_LISTA = Object.keys(MOTIVOS) as MotivoObjecion[];

/** Si un motivo procede según el tipo de examen. */
export function motivoAdmisible(motivo: MotivoObjecion, tipo: "directo" | "contra"): boolean {
  if (motivo === "sugestiva") return tipo === "directo";
  return true;
}
