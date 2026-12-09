/**
 * Estudiante de ejemplo: juega tres audiencias completas con el motor de demostración, sin IA ni red,
 * para mostrar el simulador con progreso real (actas, informes, rúbricas, teoría del caso).
 * La primera audiencia tiene los errores típicos de quien empieza; la tercera, el oficio aprendido.
 */
import { extraerCitas, formaPregunta, uid } from "./analisis";
import { CASOS } from "./casos";
import { segun } from "./edicion";
import { XP } from "./gamificacion";
import { demoAlegatoRival, demoAlegatoUsuario, demoEvaluacion, demoPreguntaRival, demoPreguntaUsuario } from "./ia/demo";
import type { TurnoRequest } from "./ia/esquemas";
import { aplicarEfecto, entrada, nuevaSesion, textoApertura, textoLlamadoTestigo, textoResolucionObjecion, textoUltimaPalabra } from "./motor";
import { JUECES, RIVALES, juezPorId, rivalPorId } from "./npcs";
import { medir, TIEMPO_ALEGATO } from "./oratoria";
import { LIMITE_PREGUNTAS, PREGUNTAS_RIVAL, construirPasos, describirPaso } from "./procedimiento";
import { teoriaParaEvaluar, toquesAlegato, toquesRespuesta } from "./teoria";
import type { Caso, EntradaActa, Evaluacion, Fuero, MotivoObjecion, Parte, Paso, Sesion } from "./types";

export const NOMBRE_EJEMPLO = segun("Julieta Ferreyra", "Rebeca Alvarado");
/** Semilla elegida para que la progresión se lea clara: pierde la primera, empata la segunda, gana la tercera. */
const SEMILLA = segun(28, 13);

export interface AudienciaEjemplo {
  caso: Caso;
  sesion: Sesion;
  evaluacion: Evaluacion;
  /** Días antes de hoy en que se litigó. */
  diasAtras: number;
}

type Examen = Extract<Paso, { kind: "examen" }>;
type Alegato = Extract<Paso, { kind: "alegato" }>;

/** Qué tan bien litiga en cada audiencia: 0 recién empieza, 2 ya aprendió el oficio. */
type Oficio = 0 | 1 | 2;

const DIRECTO = [
  "¿Qué relación tiene usted con los hechos de este caso?",
  "Describa lo que vio aquel día.",
  "¿Qué ocurrió a continuación?",
  "¿Qué más pudo observar?",
  "¿Qué hizo usted después?",
];

const sinPunto = (s: string) => s.replace(/[.\s]+$/, "");
const minus = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** Una debilidad de la ficha ("Él mismo envió…") dicha al testigo ("usted mismo envió…"). */
const aUsted = (s: string) => minus(sinPunto(s)).replace(/^(él|ella) mism([oa])/, "usted mism$2");
/** Agrega el punto final si no lo tiene ("S.A. de C.V." ya lo trae). */
const conPunto = (s: string) => (/[.]$/.test(s) ? s : `${s}.`);
const unir = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);

function alegatoPropio(caso: Caso, parte: Parte, momento: "apertura" | "cierre", oficio: Oficio): string {
  const lado = caso.partes[parte];
  const testigos = caso.testigos.filter((t) => t.ofrecidoPor === parte).map((t) => t.nombre);
  const docs = caso.prueba.filter((p) => p.ofrecidaPor === parte || p.ofrecidaPor === "comun").map((p) => p.titulo.toLowerCase());
  const pretension = minus(sinPunto(lado.pretension));
  const quien = /fiscal/i.test(lado.nombre) ? "Habla la Fiscalía." : conPunto(`Represento a ${lado.nombre}`);
  const primera = conPunto(lado.teoria.split(/(?<=\.)\s/)[0]);
  if (momento === "apertura") {
    if (oficio === 0) return `Señoría, buenos días. ${quien} ${primera} Creemos que la prueba lo va a demostrar.`;
    return `Señoría, buenos días. ${quien} ${lado.teoria} ${lado.claves[0] ?? ""} Lo vamos a acreditar con el testimonio de ${unir(testigos) || "los testigos"} y con ${unir(docs.slice(0, 2))}. Al finalizar la audiencia, solicitaremos ${pretension}.`;
  }
  if (oficio === 0) return `Señoría: creo que quedó claro que tenemos razón. ${primera} Por eso pido que se resuelva a nuestro favor.`;
  const claves = lado.claves.slice(0, oficio === 2 ? 3 : 1).join(" ");
  const anclas = testigos.length ? ` ${testigos.length > 1 ? "Los testigos" : "El testigo"} ${unir(testigos)} lo ${testigos.length > 1 ? "declararon" : "declaró"} sin contradicciones, y así lo muestran ${unir(docs.slice(0, 2))}.` : ` Así lo muestran ${unir(docs.slice(0, 2))}.`;
  return `Señoría: la prueba producida en esta audiencia confirma lo que anticipamos en la apertura. ${lado.teoria} ${claves}${anclas} Por lo expuesto, solicitamos ${pretension}.`;
}

function preguntasDirecto(t: Caso["testigos"][number], oficio: Oficio): string[] {
  // Con oficio, tantas preguntas como hechos sabe el testigo: no se le pregunta lo que no sabe.
  const base = DIRECTO.slice(0, oficio === 0 ? 3 : Math.max(3, Math.min(oficio === 1 ? 4 : 5, t.sabe.length)));
  if (oficio === 0) {
    // Los errores de quien empieza: una sugestiva y una compuesta con su propio testigo.
    base.splice(2, 0, "Usted estaba presente y vio todo lo que pasó, ¿verdad?");
    base.splice(4, 0, "¿Dónde estaba usted y qué fue lo primero que vio?");
  } else if (oficio === 1) {
    base.splice(3, 0, "¿No es cierto que usted lo vio todo con claridad?");
  }
  return base.slice(0, LIMITE_PREGUNTAS.directo);
}

function preguntasContra(t: Caso["testigos"][number], oficio: Oficio): string[] {
  const directas = t.debilidades.map((d) => `¿Es cierto que ${aUsted(d)}?`);
  if (oficio === 0) return ["¿Por qué está tan seguro de lo que declaró?", ...directas.slice(0, 1), "¿Qué otra cosa puede decirnos de lo que pasó?"];
  if (oficio === 1) return [...directas.slice(0, 2), "¿Por qué no lo mencionó antes?"];
  return directas.slice(0, LIMITE_PREGUNTAS.contra);
}

/** Si objeta, con qué motivo. Quien empieza deja pasar todo; con oficio, objeta casi siempre y bien. */
function decideObjetar(objetable: boolean, motivo: MotivoObjecion | null, oficio: Oficio, n: number): MotivoObjecion | null {
  if (!objetable || !motivo) return oficio === 1 && n === 2 ? "conclusiva" : null;
  if (oficio === 0) return null;
  if (oficio === 1) return n % 2 === 0 ? motivo : null;
  return motivo;
}

function simularAudiencia(caso: Caso, parte: Parte, rivalId: string, juezId: string, oficio: Oficio, nombre: string): { sesion: Sesion; evaluacion: Evaluacion } {
  let s = nuevaSesion(caso, parte, rivalId, juezId, "guiado");
  const pasos = construirPasos(caso);
  const rival = rivalPorId(rivalId);
  const juez = juezPorId(juezId);
  const rivalParte: Parte = parte === "A" ? "B" : "A";

  const decir = (e: EntradaActa) => {
    s = { ...s, acta: [...s.acta, e] };
    return e;
  };
  const efecto = (conviccion = 0, credibilidad = 0, motivo?: string) => {
    const delta = Math.round(conviccion);
    const registro = delta && motivo ? [...(s.registro ?? []), { id: uid("m"), paso: s.pasoIdx, delta, texto: motivo }].slice(-60) : (s.registro ?? []);
    s = { ...s, medidores: aplicarEfecto(s.medidores, s.parte, conviccion, credibilidad), registro };
  };
  const stat = (k: keyof Sesion["stats"], n = 1) => (s = { ...s, stats: { ...s.stats, [k]: s.stats[k] + n } });
  const xp = (n: number) => (s = { ...s, medidores: { ...s.medidores, xp: s.medidores.xp + n } });
  const req = (idx: number, extra: Partial<TurnoRequest> = {}): TurnoRequest => ({
    caso,
    parteUsuario: parte,
    rivalId,
    juezId,
    modo: "guiado",
    paso: pasos[idx],
    pasoIdx: idx,
    acta: s.acta.slice(-80),
    patrones: [],
    accion: "pregunta_usuario",
    ...extra,
  });

  pasos.forEach((p, idx) => {
    s = { ...s, pasoIdx: idx, preguntasEnPaso: 0 };
    if (p.kind === "apertura") {
      decir(entrada(idx, "juez", juez.nombre, textoApertura(caso, s, nombre), "apertura"));
      return;
    }
    if (p.kind === "alegato") {
      decir(entrada(idx, "sistema", "", describirPaso(caso, p), "nota"));
      if (p.parte !== parte) {
        const r = demoAlegatoRival(req(idx, { accion: "alegato_rival" }));
        decir(entrada(idx, p.parte, rival.nombre, r.texto, "alegato", { citas: extraerCitas(r.texto, caso.normas) }));
        efecto(r.efecto.conviccion, 0, `Alegato de ${rival.nombre}`);
        return;
      }
      alegar(p, idx);
      return;
    }
    if (p.kind === "examen") {
      decir(entrada(idx, "sistema", "", describirPaso(caso, p), "nota"));
      decir(entrada(idx, "juez", juez.nombre, textoLlamadoTestigo(caso, p), "nota"));
      if (p.examinador === parte) examinar(p, idx);
      else soportarExamen(p, idx);
      return;
    }
    if (p.kind === "ultima_palabra") {
      decir(entrada(idx, "sistema", "", describirPaso(caso, p), "nota"));
      decir(entrada(idx, "testigo", caso.partes.B.nombre, textoUltimaPalabra(caso), "nota"));
    }
  });

  function alegar(p: Alegato, idx: number) {
    const texto = alegatoPropio(caso, parte, p.momento, oficio);
    const citas = extraerCitas(texto, caso.normas);
    const ok = citas.filter((c) => c.estado === "verificada").length;
    const oral = medir(texto, TIEMPO_ALEGATO[p.momento], null);
    const toques = toquesAlegato(caso, parte, texto, p.momento);
    const a = decir(entrada(idx, parte, nombre, texto, "alegato", { citas, oral, ...(toques.length ? { toques } : {}) }));
    if (ok) stat("citasVerificadas", ok);
    xp(XP.alegato + XP.citaVerificada * Math.min(ok, 4));
    const r = demoAlegatoUsuario(req(idx, { accion: "alegato_usuario", texto }));
    s = { ...s, acta: s.acta.map((e) => (e.id === a.id ? { ...e, calidad: r.calidad, porque: r.porque } : e)) };
    if (r.observacion) decir(entrada(idx, "juez", juez.nombre, r.observacion, "nota"));
    efecto(r.efecto.conviccion, r.efecto.credibilidad, r.porque);
    if (r.calidad === "brillante") xp(15);
    if (r.mentor) decir(entrada(idx, "mentor", "Mentor", r.mentor, "nota"));
  }

  function examinar(p: Examen, idx: number) {
    const t = caso.testigos.find((x) => x.id === p.testigoId)!;
    const preguntas = p.tipo === "directo" ? preguntasDirecto(t, oficio) : preguntasContra(t, oficio);
    for (const texto of preguntas) {
      const forma = formaPregunta(texto);
      const q = decir(entrada(idx, parte, nombre, texto, "pregunta", { forma }));
      stat("preguntasUsuario");
      if (p.tipo === "directo" && forma === "sugestiva") stat("sugestivasEnDirecto");
      if (p.tipo === "contra" && forma === "abierta") stat("abiertasEnContra");
      if (forma === "compuesta") stat("compuestas");
      const r = demoPreguntaUsuario(req(idx, { texto }));
      if (r.objecion) {
        decir(entrada(idx, rivalParte, rival.nombre, r.objecion.fundamento, "objecion", { motivo: r.objecion.motivo }));
        if (r.resolucion) {
          decir(entrada(idx, "juez", juez.nombre, r.resolucion.texto, "resolucion", { haLugar: r.resolucion.haLugar, motivo: r.objecion.motivo }));
          if (r.resolucion.haLugar) stat("objecionesRecibidasHaLugar");
        }
      }
      if (r.respuesta) {
        const toques = toquesRespuesta(caso, p, texto, r.respuesta);
        decir(entrada(idx, "testigo", t.nombre, r.respuesta, "respuesta", toques.length ? { toques } : {}));
      }
      s = { ...s, acta: s.acta.map((e) => (e.id === q.id ? { ...e, calidad: r.calidad, porque: r.porque } : e)) };
      efecto(r.efecto.conviccion, r.efecto.credibilidad, r.porque);
      xp(r.calidad === "brillante" ? 8 : r.calidad === "buena" ? 4 : 0);
      if (r.mentor && oficio < 2) decir(entrada(idx, "mentor", "Mentor", r.mentor, "nota"));
      s = { ...s, preguntasEnPaso: s.preguntasEnPaso + 1 };
    }
    decir(entrada(idx, parte, nombre, "Sin más preguntas, Señoría.", "nota"));
  }

  function soportarExamen(p: Examen, idx: number) {
    const t = caso.testigos.find((x) => x.id === p.testigoId)!;
    const total = PREGUNTAS_RIVAL[p.tipo];
    for (let k = 1; k <= total; k++) {
      const q = demoPreguntaRival(req(idx, { accion: "pregunta_rival", numeroPregunta: k, totalPreguntas: total }));
      const pregunta = decir(entrada(idx, p.examinador, rival.nombre, q.pregunta, "pregunta", { forma: formaPregunta(q.pregunta) }));
      const motivo = decideObjetar(q.objetable, q.motivo, oficio, k);
      if (!motivo) {
        if (q.objetable && q.motivo && (q.motivo !== "sugestiva" || p.tipo === "directo")) {
          stat("objecionesPerdidas");
          s = { ...s, acta: s.acta.map((e) => (e.id === pregunta.id ? { ...e, perdida: q.motivo!, porque: q.explicacion } : e)) };
        }
        const toques = toquesRespuesta(caso, p, q.pregunta, q.respuesta);
        decir(entrada(idx, "testigo", t.nombre, q.respuesta, "respuesta", toques.length ? { toques } : {}));
        efecto(q.efecto.conviccion, 0, `Contraparte: ${minus(q.intencion)}`);
        continue;
      }
      const procede = motivo !== "sugestiva" || p.tipo === "directo";
      const haLugar = q.objetable && procede;
      const exacto = haLugar && q.motivo === motivo;
      const explicacion = procede ? q.explicacion : "En contrainterrogatorio las preguntas sugestivas están permitidas.";
      decir(
        entrada(idx, parte, nombre, `Objeción, Señoría: la pregunta es ${motivo}.`, "objecion", {
          motivo,
          calidad: exacto ? "brillante" : haLugar ? "buena" : "error",
          porque: exacto ? `Objeción exacta: ${explicacion}` : haLugar ? "La pregunta era objetable, pero por otro motivo." : `No correspondía objetar. ${explicacion}`,
        }),
      );
      decir(entrada(idx, "juez", juez.nombre, textoResolucionObjecion(juez.id, haLugar, exacto || !haLugar, explicacion), "resolucion", { haLugar, motivo }));
      if (haLugar) {
        const combo = s.medidores.combo + 1;
        s = { ...s, medidores: { ...s.medidores, combo } };
        stat("objecionesAcertadas");
        efecto(3, exacto ? 4 : 1, "Objeción admitida: la pregunta no se respondió");
        xp(exacto ? XP.objecionAcertada + (combo - 1) * 5 : 10);
        decir(entrada(idx, rivalParte, rival.nombre, "Retiro la pregunta, Señoría.", "nota"));
      } else {
        s = { ...s, medidores: { ...s.medidores, combo: 0 } };
        stat("objecionesErradas");
        efecto(-1, -5, "Objeción rechazada");
        const toques = toquesRespuesta(caso, p, q.pregunta, q.respuesta);
        decir(entrada(idx, "testigo", t.nombre, q.respuesta, "respuesta", toques.length ? { toques } : {}));
        efecto(q.efecto.conviccion, 0, `Contraparte: ${minus(q.intencion)}`);
      }
    }
    decir(entrada(idx, p.examinador, rival.nombre, "No hay más preguntas, Señoría.", "nota"));
  }

  const idxVeredicto = pasos.findIndex((p) => p.kind === "veredicto");
  decir(entrada(idxVeredicto, "sistema", "", describirPaso(caso, pasos[idxVeredicto]), "nota"));
  const evaluacion = demoEvaluacion({
    caso,
    parteUsuario: parte,
    juezId,
    acta: s.acta,
    stats: { ...s.stats, muletillas: 0, alegatosExcedidos: 0 },
    conviccion: s.medidores.conviccion,
    credibilidad: s.medidores.credibilidad,
    teoria: teoriaParaEvaluar(caso, parte, s.acta),
  });
  decir(entrada(idxVeredicto, "juez", juez.nombre, evaluacion.sentencia.texto, "veredicto"));
  return { sesion: { ...s, pasoIdx: idxVeredicto, motor: "demo" }, evaluacion };
}

/** Generador con semilla: el motor de demostración sortea, y el ejemplo tiene que salir igual cada vez. */
function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Las tres audiencias del ejemplo, de la más vieja a la más nueva, una por materia. */
export function simularEstudiante(nombre = NOMBRE_EJEMPLO, semilla = SEMILLA): AudienciaEjemplo[] {
  const original = Math.random;
  Math.random = azar(semilla);
  try {
    return audiencias(nombre);
  } finally {
    Math.random = original;
  }
}

function audiencias(nombre: string): AudienciaEjemplo[] {
  const orden: Fuero[] = ["laboral", "civil", "penal"];
  const plan: { oficio: Oficio; parte: Parte; diasAtras: number }[] = [
    { oficio: 0, parte: "A", diasAtras: 12 },
    { oficio: 1, parte: "B", diasAtras: 6 },
    { oficio: 2, parte: "A", diasAtras: 1 },
  ];
  return plan.map(({ oficio, parte, diasAtras }, i) => {
    const caso = CASOS.find((c) => c.fuero === orden[i]) ?? CASOS[i % CASOS.length];
    const rival = RIVALES[Math.min(RIVALES.length - 1, i)];
    const juez = JUECES[i % JUECES.length];
    const { sesion, evaluacion } = simularAudiencia(caso, parte, rival.id, juez.id, oficio, nombre);
    return { caso, sesion, evaluacion, diasAtras };
  });
}
