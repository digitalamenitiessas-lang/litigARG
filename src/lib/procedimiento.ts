import type { Caso, MotivoObjecion, Parte, Paso } from "./types";
import { FUEROS } from "./casos";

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

export function etapas(caso: Caso): { id: Etapa; nombre: string }[] {
  const penal = caso.fuero === "penal";
  return [
    { id: "apertura", nombre: penal ? "Apertura del debate" : "Apertura" },
    { id: "alegatos", nombre: penal ? "Alegatos de apertura" : "Alegatos iniciales" },
    { id: "prueba", nombre: penal ? "Producción de prueba" : "Prueba testimonial" },
    { id: "cierre", nombre: penal ? "Alegatos de clausura" : "Alegatos finales" },
    { id: "resolucion", nombre: penal ? "Veredicto" : "Sentencia" },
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
      const tipo = paso.tipo === "directo" ? "Examen directo" : "Contraexamen";
      return `${tipo} de ${t?.nombre ?? "testigo"} · ${nombreParte(caso, paso.examinador)}`;
    }
    case "ultima_palabra":
      return "Última palabra del imputado";
    case "veredicto":
      return caso.fuero === "penal" ? "Veredicto" : "Sentencia";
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
          ? "Examen directo de tu testigo: usá preguntas abiertas (qué, cómo, cuándo, dónde, describa). Las preguntas sugestivas están vedadas y la contraparte puede objetarlas."
          : "Contraexamen: preguntas cerradas y cortas, una idea por pregunta, sobre puntos que debiliten al testigo. No le pidas que explique: controlalo.";
      return directo
        ? "La contraparte examina a su testigo. Si hace una pregunta sugestiva o indebida, objetá antes de que el testigo conteste."
        : "La contraparte contraexamina a tu testigo. Las sugestivas están permitidas en contraexamen, pero no las capciosas, compuestas u hostigantes.";
    }
    case "ultima_palabra":
      return "Antes del veredicto, el imputado puede decir unas palabras finales.";
    case "veredicto":
      return caso.fuero === "penal"
        ? "El tribunal delibera y dicta su veredicto."
        : "El tribunal dicta sentencia.";
  }
}

export const LIMITE_PREGUNTAS = { directo: 6, contra: 5 } as const;
export const PREGUNTAS_RIVAL = { directo: 4, contra: 3 } as const;

export const MOTIVOS: Record<MotivoObjecion, { nombre: string; definicion: string }> = {
  sugestiva: {
    nombre: "Sugestiva",
    definicion: "La pregunta sugiere la respuesta. Vedada en examen directo; admitida en contraexamen.",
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
