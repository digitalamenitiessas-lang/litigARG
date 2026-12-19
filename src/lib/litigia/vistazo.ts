import { dimensionMasDebil, patronesActivos, type Habilidades, type Mision, type Patrones } from "../adaptativo";
import { casoDe, type Catalogo } from "../catalogo";
import { V } from "../edicion";
import { DIMENSIONES, PATRONES, nivelDe } from "../gamificacion";
import { conviccionPropia, nombreEscena, pasosDeSesion } from "../motor";
import { actorDe, describirPaso, etapaDe } from "../procedimiento";
import { NOMBRE_ESTADO, estadoTeoria, objetivosDelExamen, type EstadoProp } from "../teoria";
import type { Caso, Dimension, EntradaActa, EstadisticasSesion, Modo, Paso, PatronId, ResumenSesion, Sesion } from "../types";

/**
 * Lo que LitigIA ve de la pantalla: dónde está la persona, qué está haciendo y cómo le va. Solo incluye lo que la
 * persona tiene a la vista (nunca la teoría de la contraparte ni lo que los testigos callan), porque LitigIA puede
 * contárselo y porque viaja a la IA.
 */

export type Pantalla =
  | "despacho"
  | "casos"
  | "caso-nuevo"
  | "preparacion"
  | "audiencia"
  | "informe"
  | "entrenamiento"
  | "rivales"
  | "progreso"
  | "guia"
  | "catedra"
  | "cuenta"
  | "tutorial"
  | "diagnostico"
  | "otra";

/** Lo que hace falta del estado de la app (un recorte del store). */
export interface Fuente {
  perfil: { nombre: string; nivel: string } | null;
  xp: number;
  elo: number;
  habilidades: Habilidades;
  patrones: Patrones;
  historial: ResumenSesion[];
  sesiones: Record<string, Sesion>;
  casosIA: Caso[];
  misiones: { fecha: string; items: Mision[] } | null;
  tutorial: { hecho: boolean };
  ajustes: { modo: Modo; mentorSilencioso?: boolean };
}

export interface VistazoSala {
  sesionId: string;
  caso: Caso;
  sesion: Sesion;
  paso: Paso | undefined;
  modo: Modo;
  /** Le toca actuar a la persona en este paso. */
  turnoPropio: boolean;
  examen: Extract<Paso, { kind: "examen" }> | null;
  /** El examen es de la persona (lo hace ella). */
  examenPropio: boolean;
  testigo: string | null;
  preguntasEnPaso: number;
  limitePreguntas: number;
  mapa: EstadoProp[];
  /** Lo que todavía falta obtener del testigo que examina (solo en modo guiado, como lo muestra la sala). */
  faltan: string[];
  stats: EstadisticasSesion;
  conviccion: number;
  credibilidad: number;
  /** Hay una pregunta de la contraparte en curso (ventana de objeción): no es momento de interrumpir. */
  ocupada: boolean;
  mentorSilencioso: boolean;
}

export interface Vistazo {
  pantalla: Pantalla;
  /** Una oración: dónde está y qué hace. */
  donde: string;
  /** Lo que se ve, en líneas cortas. */
  detalle: string[];
  /** "plataforma": en una audiencia en modo competencia, LitigIA solo explica cómo se usa la plataforma. */
  asistencia: "plena" | "plataforma";
  sala?: VistazoSala;
  informe?: { sesion: Sesion; caso: Caso | undefined };
  /** Dimensión más floja según el historial, si ya litigó. */
  debil: Dimension | null;
  patrones: PatronId[];
  audiencias: number;
  docente: boolean;
  /** Audiencia sin terminar (para retomarla). */
  enCurso: { sesionId: string; caso: Caso } | null;
}

const PANTALLAS: [RegExp, Pantalla][] = [
  [/^\/$/, "despacho"],
  [/^\/casos\/nuevo/, "caso-nuevo"],
  [/^\/casos/, "casos"],
  [/^\/sala\//, "preparacion"],
  [/^\/informe\//, "informe"],
  [/^\/entrenamiento/, "entrenamiento"],
  [/^\/rivales/, "rivales"],
  [/^\/progreso/, "progreso"],
  [/^\/guia/, "guia"],
  [/^\/catedra/, "catedra"],
  [/^\/cuenta/, "cuenta"],
  [/^\/tutorial/, "tutorial"],
  [/^\/diagnostico/, "diagnostico"],
];

const DONDE: Record<Pantalla, string> = {
  despacho: "Está en el despacho, la pantalla de inicio.",
  casos: "Está mirando la lista de casos.",
  "caso-nuevo": "Está por crear un caso nuevo con IA.",
  preparacion: "Está preparando un caso antes de entrar a la sala.",
  audiencia: "Está litigando una audiencia.",
  informe: "Está leyendo el informe de una audiencia.",
  entrenamiento: "Está en Entrenamiento, con los ejercicios cortos.",
  rivales: "Está mirando el circuito de rivales.",
  progreso: "Está mirando su progreso.",
  guia: "Está leyendo la Guía del litigante.",
  catedra: "Está en la cátedra, donde se configura el simulador para un curso.",
  cuenta: "Está en la pantalla de su cuenta.",
  tutorial: "Está haciendo el tutorial jugable.",
  diagnostico: "Está haciendo el diagnóstico inicial.",
  otra: "Está navegando la plataforma.",
};

const RESULTADO: Record<ResumenSesion["resultado"], string> = { victoria: "ganó", derrota: "perdió", empate: "empató" };

const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

/** Quién habló, visto desde la persona. */
function rotulo(e: EntradaActa, parte: Sesion["parte"]): string {
  if (e.hablante === parte) return "Vos";
  if (e.hablante === "A" || e.hablante === "B") return `Contraparte (${e.nombre})`;
  if (e.hablante === "juez") return `Tribunal (${e.nombre})`;
  if (e.hablante === "testigo") return `Testigo (${e.nombre})`;
  return e.nombre;
}

export function vistazo(pathname: string, sesionParam: string | null, f: Fuente, cat: Catalogo): Vistazo {
  let pantalla: Pantalla = PANTALLAS.find(([r]) => r.test(pathname))?.[1] ?? "otra";
  const detalle: string[] = [];
  const audiencias = f.historial.length;
  const conDatos = Object.values(f.habilidades).some((h) => h.n > 0);
  const debil = conDatos ? dimensionMasDebil(f.habilidades) : null;
  const patrones = patronesActivos(f.patrones);
  const docente = f.perfil?.nivel === "docente";

  const abiertas = Object.values(f.sesiones)
    .filter((s) => !s.finalizada)
    .sort((a, b) => b.iniciada - a.iniciada);
  const primera = abiertas[0];
  const casoAbierto = primera ? casoDe(cat, primera.casoId, f.casosIA) : undefined;
  const enCurso = primera && casoAbierto ? { sesionId: primera.id, caso: casoAbierto } : null;

  // Perfil, siempre.
  if (f.perfil) {
    const n = nivelDe(f.xp);
    detalle.push(
      `Persona: ${f.perfil.nombre}, ${docente ? "docente" : `nivel ${n.nivel}`}, puntaje de litigante ${f.elo}, ${audiencias} ${audiencias === 1 ? "audiencia terminada" : "audiencias terminadas"}${f.tutorial.hecho ? "" : ", tutorial sin hacer"}.`,
    );
  }
  if (debil) detalle.push(`Su dimensión más floja hasta ahora: ${DIMENSIONES[debil].nombre}.`);
  if (patrones.length) detalle.push(`Hábitos que repite (y que los rivales aprovechan): ${patrones.slice(0, 3).map((p) => PATRONES[p].texto).join(" ")}`);
  const ultimas = f.historial.slice(-3).reverse();
  if (ultimas.length)
    detalle.push(`Últimas audiencias: ${ultimas.map((h) => `${h.caratula} (${RESULTADO[h.resultado]}, ${h.puntaje}/100)`).join("; ")}.`);

  let sala: VistazoSala | undefined;
  let informe: Vistazo["informe"];

  if (pantalla === "preparacion") {
    const casoId = decodeURIComponent(pathname.split("/")[2] ?? "");
    const caso = casoDe(cat, casoId, f.casosIA);
    const sesion = sesionParam ? f.sesiones[sesionParam] : undefined;
    if (caso && sesion && !sesion.finalizada) {
      pantalla = "audiencia";
      sala = datosSala(caso, sesion, f, cat);
      detalle.push(...detalleSala(sala));
    } else if (caso) {
      detalle.push(
        `Caso: ${caso.titulo} (${caso.caratula}), ${V.fuero} ${caso.fuero}, dificultad ${caso.dificultad} de 3.`,
        `Resumen: ${recortar(caso.resumen, 500)}`,
        `Testigos: ${caso.testigos.map((t) => `${t.nombre}, ${t.ocupacion} (ofrecido por ${caso.partes[t.ofrecidoPor].rol.toLowerCase()})`).join("; ")}.`,
        `Partes: ${caso.partes.A.rol} (${caso.partes.A.nombre}) y ${caso.partes.B.rol} (${caso.partes.B.nombre}). La persona todavía puede elegir cuál litiga.`,
      );
    }
  }

  if (pantalla === "informe") {
    const id = decodeURIComponent(pathname.split("/")[2] ?? "");
    const sesion = f.sesiones[id];
    if (sesion) {
      const caso = casoDe(cat, sesion.casoId, f.casosIA);
      informe = { sesion, caso };
      const ev = sesion.evaluacion;
      const resumen = f.historial.find((h) => h.id === sesion.id);
      if (caso) detalle.push(`Informe de: ${caso.titulo}, litigado como ${caso.partes[sesion.parte].rol.toLowerCase()}.`);
      if (resumen) detalle.push(`Resultado: ${RESULTADO[resumen.resultado]}, puntaje ${resumen.puntaje}/100.`);
      if (ev) {
        detalle.push(`Devolución: ${recortar(ev.resumen, 600)}`);
        detalle.push(`Rúbrica (1 a 5): ${ev.dimensiones.map((d) => `${DIMENSIONES[d.id].nombre} ${d.puntaje}`).join(", ")}.`);
        const floja = [...ev.dimensiones].sort((a, b) => a.puntaje - b.puntaje)[0];
        if (floja) detalle.push(`Para mejorar en ${DIMENSIONES[floja.id].nombre}: ${recortar(floja.mejora, 400)}`);
        if (ev.fortalezas.length) detalle.push(`Fortalezas: ${ev.fortalezas.slice(0, 3).join(" ")}`);
        if (ev.aMejorar.length) detalle.push(`A mejorar: ${ev.aMejorar.slice(0, 3).join(" ")}`);
      }
      if (caso) {
        const mapa = estadoTeoria(caso, sesion.parte, sesion.acta, sesion.plan);
        if (mapa.length) detalle.push(`Teoría del caso al final: ${mapa.map((e) => `${e.numero} ${NOMBRE_ESTADO[e.estado].toLowerCase()}`).join(", ")}.`);
      }
    }
  }

  if (pantalla === "despacho" || pantalla === "progreso") {
    const pend = f.misiones?.items.filter((m) => !m.completada) ?? [];
    if (pend.length) detalle.push(`Misiones de hoy sin completar: ${pend.map((m) => m.texto).join("; ")}.`);
  }
  if (enCurso && pantalla !== "audiencia") detalle.push(`Tiene una audiencia sin terminar: ${enCurso.caso.titulo}.`);

  const asistencia = sala && sala.modo === "competencia" ? "plataforma" : "plena";
  return { pantalla, donde: DONDE[pantalla], detalle, asistencia, sala, informe, debil, patrones, audiencias, docente, enCurso };
}

function datosSala(caso: Caso, sesion: Sesion, f: Fuente, cat: Catalogo): VistazoSala {
  const pasos = pasosDeSesion(caso, sesion);
  const paso = pasos[sesion.pasoIdx];
  const examen = paso?.kind === "examen" ? paso : null;
  const examenPropio = Boolean(examen && examen.examinador === sesion.parte);
  const mapa = estadoTeoria(caso, sesion.parte, sesion.acta, sesion.plan);
  const guiado = sesion.modo === "guiado";
  const faltan =
    guiado && examen && examenPropio
      ? objetivosDelExamen(caso, sesion.parte, examen, mapa, sesion.acta)
          .filter((o) => !o.logrado)
          .map((o) => o.dato)
      : [];
  return {
    sesionId: sesion.id,
    caso,
    sesion,
    paso,
    modo: sesion.modo,
    turnoPropio: paso ? actorDe(paso) === sesion.parte : false,
    examen,
    examenPropio,
    testigo: examen ? caso.testigos.find((t) => t.id === examen.testigoId)?.nombre ?? null : null,
    preguntasEnPaso: sesion.preguntasEnPaso,
    limitePreguntas: examen ? cat.limites.preguntas[examen.tipo] : 0,
    mapa,
    faltan,
    stats: sesion.stats,
    conviccion: conviccionPropia(sesion),
    credibilidad: sesion.medidores.credibilidad,
    ocupada: Boolean(sesion.preguntaPendiente || sesion.respuestaPendiente),
    mentorSilencioso: Boolean(f.ajustes.mentorSilencioso),
  };
}

function detalleSala(s: VistazoSala): string[] {
  const { caso, sesion, paso } = s;
  const lineas = [
    `Caso: ${caso.titulo} (${V.fuero} ${caso.fuero}). Litiga como ${caso.partes[sesion.parte].rol.toLowerCase()}, en modo ${s.modo}${sesion.tipo === "escena" ? ", practicando una sola escena" : ""}.`,
  ];
  if (paso) {
    const etapa = etapaDe(paso);
    const momento =
      paso.kind === "examen" || paso.kind === "alegato" ? nombreEscena(caso, paso, sesion.parte) : describirPaso(caso, paso);
    lineas.push(`Momento actual: ${momento} (etapa: ${etapa}).${s.turnoPropio ? " Le toca a la persona." : ""}`);
  }
  if (s.examen && s.examenPropio)
    lineas.push(
      `Lleva ${s.preguntasEnPaso} de ${s.limitePreguntas} preguntas en este ${s.examen.tipo === "directo" ? V.examenDirecto : V.contraexamen}.`,
    );
  if (s.faltan.length) lineas.push(`Todavía no obtuvo de ${s.testigo}: ${s.faltan.slice(0, 4).join("; ")}.`);
  lineas.push(
    `Convicción del tribunal: ${s.conviccion > 0 ? "+" : ""}${s.conviccion} (positivo es a su favor). Credibilidad: ${s.credibilidad}/100.`,
  );
  if (s.mapa.length)
    lineas.push(`Su teoría del caso:\n${s.mapa.map((e) => `  ${e.numero}. [${NOMBRE_ESTADO[e.estado].toLowerCase()}] ${recortar(e.texto, 220)}`).join("\n")}`);
  if (sesion.plan?.teoria) lineas.push(`Su teoría en una frase: ${recortar(sesion.plan.teoria, 400)}`);
  const st = s.stats;
  const habitos = [
    st.sugestivasEnDirecto && `${st.sugestivasEnDirecto} sugestivas en ${V.examenDirecto}`,
    st.abiertasEnContra && `${st.abiertasEnContra} abiertas en ${V.contraexamen}`,
    st.compuestas && `${st.compuestas} compuestas`,
    st.objecionesPerdidas && `${st.objecionesPerdidas} objeciones que dejó pasar`,
    st.objecionesErradas && `${st.objecionesErradas} objeciones rechazadas`,
    st.objecionesAcertadas && `${st.objecionesAcertadas} objeciones admitidas`,
  ].filter(Boolean);
  if (habitos.length) lineas.push(`En esta audiencia lleva: ${habitos.join(", ")}.`);
  const acta = sesion.acta.filter((e) => e.hablante !== "mentor" && e.hablante !== "sistema").slice(-8);
  if (acta.length) lineas.push(`Últimas intervenciones del acta:\n${acta.map((e) => `  ${rotulo(e, sesion.parte)}: ${e.gesto ? `(${e.gesto.texto}) ` : ""}${recortar(e.texto.replace(/\s+/g, " "), 280)}`).join("\n")}`);
  return lineas;
}
