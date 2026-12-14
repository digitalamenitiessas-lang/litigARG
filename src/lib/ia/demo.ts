/**
 * Motor de demostración sin IA. Permite recorrer toda la audiencia sin clave
 * de API, con reglas simples y la ficha cerrada de cada testigo. Es más rígido
 * que el motor con Claude, pero respeta el procedimiento y la prueba.
 */
import { extraerCitas, formaPregunta, normalizar, similitud } from "../analisis";
import { calidadAlegato, calidadPregunta, estadoInicial, estadoTras } from "../devolucion";
import { FUEROS } from "../casos";
import { rivalConCatedra, type ContextoCatedra } from "../catalogo";
import { ES_SV, V, segun } from "../edicion";
import { NORMAS_POR_ID, etiquetaNorma } from "../normas";
import { conArticulo } from "../motor";
import { juezPorId, rivalPorId } from "../npcs";
import type { Caso, Dimension, EntradaActa, EstadoTestigo, Evaluacion, MotivoObjecion, Parte, PatronId, Testigo } from "../types";
import type { AlegatoRival, AlegatoUsuario, PreguntaRival, RespuestaPreguntaUsuario, TeoriaEvaluar, TurnoRequest } from "./esquemas";

const azar = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
let propios = new Set<string>();
/** Palabras que en el caso aparecen con mayúscula a mitad de oración: nombres propios. */
/** Fuente de citas a partir de lo que envió la cátedra. */
function fuenteDe(ctx?: ContextoCatedra) {
  if (!ctx) return undefined;
  return {
    normasPorId: { ...NORMAS_POR_ID, ...Object.fromEntries(ctx.normas.map((n) => [n.id, n])) },
    cuerposExtra: ctx.cuerpos,
    fallos: ctx.fallos,
    fallosPertinentes: ctx.fallos.map((f) => f.id),
  };
}

function motivoVale(ctx: ContextoCatedra | undefined, motivo: MotivoObjecion, tipo: "directo" | "contra"): boolean {
  const m = ctx?.motivos?.[motivo];
  if (!m) return motivo !== "sugestiva" || tipo === "directo";
  return m.activo && (tipo === "directo" ? m.enDirecto : m.enContra);
}

function registrarNombresPropios(caso: Caso) {
  const textos = JSON.stringify(caso);
  propios = new Set([...textos.matchAll(/[a-záéíóúñ,]\s([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)/g)].map((m) => m[1]));
}
const minus = (s: string) => {
  const primera = s.match(/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+/)?.[0];
  return primera && propios.has(primera) ? s : s.charAt(0).toLowerCase() + s.slice(1);
};
const sinPunto = (s: string) => s.replace(/[.\s]+$/, "");
/** "a", "a y b", "a, b y c". */
const unir = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

type Examen = Extract<TurnoRequest["paso"], { kind: "examen" }>;

function testigoDe(caso: Caso, paso: Examen) {
  return caso.testigos.find((t) => t.id === paso.testigoId)!;
}

function preguntasDelPaso(acta: EntradaActa[], pasoIdx: number) {
  return acta.filter((e) => e.paso === pasoIdx && e.tipo === "pregunta").map((e) => e.texto);
}

function resolucionTexto(juezId: string, haLugar: boolean, motivo: MotivoObjecion): string {
  const juez = juezPorId(juezId);
  if (juez.id === "villafane") return haLugar ? "Ha lugar. Reformule." : "No ha lugar. Continúe.";
  if (juez.id === "cainzo")
    return haLugar ? `Ha lugar: la pregunta es ${motivo}. Vaya al punto, ${segun("letrado", "licenciado")}.` : "No ha lugar. Sigamos.";
  return haLugar
    ? `Ha lugar. La pregunta resulta ${motivo}; le pido que la reformule de manera que el testigo relate por sí mismo.`
    : "No ha lugar. La pregunta es admisible en este tipo de examen. Puede responder.";
}

/** Cómo se presenta el testigo al acreditarlo. El grado policial no forma parte del nombre. */
function presentacion(t: Testigo): string {
  const nombre = t.nombre.replace(segun(/^(cabo|sargento|suboficial|oficial|subcomisario|comisario|inspector|agente)\s+/i, /^(agente|cabo|sargento|subinspector|inspector|subcomisionado|comisionado|oficial)\s+/i), "");
  return `Me llamo ${nombre}, tengo ${t.edad} años y soy ${t.ocupacion.charAt(0).toLowerCase() + t.ocupacion.slice(1)}.`;
}

/** Preguntas de acreditación: quién es el testigo. Se buscan sobre el texto normalizado (sin tildes ni signos). */
const ACREDITACION = /\b(su nombre|nombre completo|como se llama usted|como se llama$|su edad|que edad tiene|cuantos anos tiene|a que se dedica|en que trabaja|donde trabaja|su ocupacion|su profesion|presentese|quien es usted)\b/;

function respuestaTestigo(caso: Caso, paso: Examen, pregunta: string, usadas: Set<string>): { texto: string; favorable: number; acredita?: boolean } {
  const t = testigoDe(caso, paso);
  const forma = formaPregunta(pregunta);
  if (paso.tipo === "directo" && ACREDITACION.test(normalizar(pregunta)))
    return { texto: presentacion(t), favorable: 1, acredita: true };
  // Contraexamen o contrainterrogatorio sobre una debilidad: el testigo la admite.
  if (paso.tipo === "contra") {
    const deb = [...t.debilidades].sort((a, b) => similitud(pregunta, b) - similitud(pregunta, a))[0];
    if (deb && similitud(pregunta, deb) >= 0.25) {
      return {
        texto: azar(["Sí, es así.", "Sí, pero eso no cambia lo que vi.", "Bueno... sí, es cierto.", "Sí. No lo voy a negar.", "Sí, correcto."]),
        favorable: 6,
      };
    }
  }
  const ranking = [...t.sabe].sort((a, b) => similitud(pregunta, b) - similitud(pregunta, a));
  const mejor = ranking.find((s) => !usadas.has(s) && similitud(pregunta, s) >= 0.2) ?? ranking.find((s) => similitud(pregunta, s) >= 0.3);
  const noSabe = t.noSabe.find((s) => similitud(pregunta, s) >= 0.3);
  if (noSabe && (!mejor || similitud(pregunta, noSabe) > similitud(pregunta, mejor)))
    return { texto: azar(["Eso no me consta.", "No lo sé, no lo vi.", "No sabría decirle, no estaba en condiciones de verlo."]), favorable: paso.tipo === "contra" ? 2 : -1 };
  if (mejor) {
    usadas.add(mejor);
    const extra = forma === "abierta" ? ` ${ranking.find((s) => s !== mejor && !usadas.has(s)) ?? ""}` : "";
    return { texto: `${mejor}${extra}`.trim(), favorable: paso.tipo === "directo" ? (forma === "abierta" ? 4 : 2) : -2 };
  }
  if (forma === "abierta" && paso.tipo === "directo") {
    const libre = t.sabe.find((s) => !usadas.has(s));
    if (libre) {
      usadas.add(libre);
      return { texto: libre, favorable: 3 };
    }
  }
  return { texto: azar(["No recuerdo bien eso.", "No sabría precisarle.", "Eso no me consta."]), favorable: 0 };
}

function estadoActual(caso: Caso, paso: Examen): EstadoTestigo {
  return estadoInicial(testigoDe(caso, paso));
}

/** Hechos sin marcas de primera persona: sirven para armar una pregunta sugestiva del rival. */
// Con lookarounds de letra y no con \b: \b no reconoce como letra la vocal acentuada final ("escuché", "salí").
const PRIMERA_PERSONA = /(?<!\p{L})(yo|me|mi|mis|nos|vi|hice|puse|fui|salí|volví|recibí|reconocí|aprehendí|estoy|estuvimos|veníamos|usábamos|trabajé|escuché|retiré|detecté|desperté|sé|recuerdo|creo|\p{L}+é)(?!\p{L})/iu;
const esNeutral = (s: string) => !PRIMERA_PERSONA.test(s);

export function demoPreguntaUsuario(req: TurnoRequest): RespuestaPreguntaUsuario {
  registrarNombresPropios(req.caso);
  const paso = req.paso as Examen;
  const rival = rivalConCatedra(rivalPorId(req.rivalId), req.catedra);
  const pregunta = req.texto ?? "";
  const forma = formaPregunta(pregunta);
  const previas = preguntasDelPaso(req.acta, req.pasoIdx);
  // La pregunta actual ya figura al final del acta: no se compara consigo misma.
  if (previas.length && previas[previas.length - 1] === pregunta) previas.pop();
  // La igualdad literal cubre las preguntas hechas solo de palabras genéricas («¿Qué hizo después?»), que no suman a la similitud.
  const repetida = previas.some((p) => normalizar(p) === normalizar(pregunta) || similitud(p, pregunta) > 0.85);

  let motivo: MotivoObjecion | null = null;
  if (repetida) motivo = "repetitiva";
  else if (forma === "sugestiva" && paso.tipo === "directo") motivo = "sugestiva";
  else if (forma === "compuesta") motivo = "compuesta";
  else if (/\b(opina|cree usted|le parece|a su juicio)\b/i.test(pregunta)) motivo = "conclusiva";
  else if (/\b(qué habría pasado|si hubiera|imagine|suponga)\b/i.test(pregunta)) motivo = "especulativa";
  // Con ajustes de la cátedra, un motivo desactivado o fuera de su ámbito no se objeta.
  if (motivo && !motivoVale(req.catedra, motivo, paso.tipo)) motivo = null;

  const objeta = motivo !== null && Math.random() < Math.min(0.95, rival.objeta + 0.35);
  const mentor = req.modo === "guiado" ? consejoPregunta(forma, paso.tipo, motivo) : null;

  const estado = estadoActual(req.caso, paso);
  if (objeta && motivo) {
    const v = calidadPregunta(paso.tipo, forma, -2, motivo);
    return {
      objecion: { motivo, fundamento: `Objeción, Señoría: la pregunta es ${motivo}.` },
      resolucion: { haLugar: true, texto: resolucionTexto(req.juezId, true, motivo) },
      respuesta: null,
      efecto: { conviccion: -2, credibilidad: -4 },
      calidad: v.calidad,
      porque: v.porque,
      estadoTestigo: estado,
      mentor,
    };
  }
  // Una respuesta abierta junta dos hechos en un mismo texto: cada hecho cuenta como dicho por separado.
  const dichas = req.acta.filter((e) => e.tipo === "respuesta").map((e) => e.texto);
  const usadas = new Set(testigoDe(req.caso, paso).sabe.filter((s) => dichas.some((d) => d.includes(s))));
  const r = respuestaTestigo(req.caso, paso, pregunta, usadas);
  // La primera presentación del testigo es la acreditación que pide el directo, no una respuesta pobre.
  const acreditaNueva = r.acredita && forma === "abierta" && !dichas.includes(r.texto);
  const v = acreditaNueva
    ? { calidad: "buena" as const, porque: segun("Acreditaste a tu testigo: el tribunal sabe quién es antes de oír su relato.", "Testigo acreditado: el tribunal sabe quién es antes de oír su relato.") }
    : calidadPregunta(paso.tipo, forma, r.favorable, null);
  const admitio = paso.tipo === "contra" && r.favorable >= 5;
  // El consejo no puede elogiar la pregunta si el acta la marca como poco útil: la forma era buena, el tema no.
  const consejo = !mentor
    ? null
    : acreditaNueva
      ? segun("Bien: acreditaste a tu testigo. Ahora llevalo a lo que vio, oyó o hizo.", "Bien: el testigo quedó acreditado. Ahora conviene llevarlo a lo que vio, oyó o hizo.")
      : paso.tipo === "directo" && forma === "abierta" && r.favorable <= 0
        ? `La forma es buena, pero el testigo no sabe de eso. ${segun("Preguntale", "Conviene preguntar")} por lo que vivió: lo que vio, oyó o hizo.`
        : mentor;
  return {
    objecion: null,
    resolucion: null,
    respuesta: r.texto,
    efecto: { conviccion: r.favorable, credibilidad: motivo ? -1 : 1 },
    calidad: v.calidad,
    porque: admitio ? `${v.porque} El testigo admitió una debilidad.` : v.porque,
    estadoTestigo: estadoTras(estado, paso.tipo, admitio, false),
    mentor: consejo,
  };
}

function consejoPregunta(forma: string, tipo: "directo" | "contra", motivo: MotivoObjecion | null): string {
  if (motivo === "repetitiva") return "Esa pregunta ya se hizo. Si querés fijar un dato, pasá al siguiente punto y retomalo en el alegato.";
  if (tipo === "directo") {
    if (forma === "sugestiva") return "En el directo, la sugestiva le quita valor a lo que dice tu testigo. Probá empezar con qué, cómo o describa.";
    if (forma === "compuesta") return "Separá la pregunta en dos: una idea por pregunta.";
    if (forma === "abierta") return "Buena pregunta abierta: dejaste que el testigo cuente. Ahora encauzalo hacia el hecho controvertido.";
    return "Pregunta cerrada: sirve para fijar un dato, pero en el directo conviene que el testigo relate.";
  }
  if (forma === "abierta") return `En el ${V.contraexamen}, las abiertas le dan espacio al testigo para reforzar su versión. Afirmá y pedí confirmación.`;
  if (forma === "compuesta") return "Pregunta compuesta: el testigo elige qué contestar. Una idea por pregunta.";
  return "Bien: cerrada y corta. Apuntá a una debilidad concreta del testigo.";
}

export function demoPreguntaRival(req: TurnoRequest): PreguntaRival {
  registrarNombresPropios(req.caso);
  const paso = req.paso as Examen;
  const rival = rivalConCatedra(rivalPorId(req.rivalId), req.catedra);
  const t = testigoDe(req.caso, paso);
  // Índice desde 0, nunca negativo: con n negativo, n % largo también lo es y la ficha devuelve undefined.
  const n = Math.max(0, Math.trunc((req.numeroPregunta ?? 1) - 1)) || 0;
  const errar = Math.random() < rival.errores;

  const estado = estadoInicial(t);
  if (paso.tipo === "directo") {
    // Una ficha sin hechos (caso generado o editado) no debe romper la audiencia.
    const hecho = t.sabe.length ? t.sabe[n % t.sabe.length] : "No recuerdo mucho más que eso.";
    // Las preguntas ya hechas en este examen no se repiten.
    const hechas = new Set(req.acta.filter((e) => e.paso === req.pasoIdx && e.tipo === "pregunta").map((e) => e.texto));
    const sugestivas = t.sabe.filter(esNeutral).map((h) => `¿No es cierto que ${minus(sinPunto(h))}?`).filter((q) => !hechas.has(q));
    const generica = "Usted vio perfectamente todo lo que pasó, ¿verdad?";
    if (errar && sugestivas.length) {
      return {
        pregunta: sugestivas[n % sugestivas.length],
        objetable: true,
        motivo: "sugestiva",
        explicacion: `Pregunta sugestiva en ${V.examenDirecto}: le pone la respuesta en la boca al propio testigo.`,
        respuesta: "Sí, así es.",
        intencion: "Fijar un hecho favorable sin dejar que el testigo lo relate.",
        estadoTestigo: estado === "nervioso" ? "sereno" : estado,
        efecto: { conviccion: -4 },
      };
    }
    if (errar && !hechas.has(generica)) {
      return {
        pregunta: generica,
        objetable: true,
        motivo: "sugestiva",
        explicacion: `Pregunta sugestiva en ${V.examenDirecto}: sugiere al testigo que afirme que vio todo.`,
        respuesta: "Sí, lo vi bien.",
        intencion: "Reforzar la credibilidad del testigo sin que lo demuestre.",
        estadoTestigo: estado,
        efecto: { conviccion: -3 },
      };
    }
    const abiertas = [
      "Para empezar, cuéntele al tribunal quién es usted y qué relación tiene con este caso.",
      "¿Qué recuerda de los hechos que se discuten en este juicio?",
      "¿Qué más pudo observar?",
      "¿Cómo puede estar seguro de lo que nos acaba de relatar?",
    ];
    return {
      pregunta: abiertas[n % abiertas.length],
      objetable: false,
      motivo: null,
      explicacion: `Pregunta abierta, admisible en ${V.examenDirecto}.`,
      respuesta: n === 0 ? presentacion(t) : hecho,
      intencion: "Dejar que el testigo relate un hecho favorable.",
      estadoTestigo: estado === "nervioso" && n > 0 ? "sereno" : estado,
      efecto: { conviccion: -5 },
    };
  }

  // Contraexamen o contrainterrogatorio del rival sobre un testigo de la parte usuaria.
  if (!t.debilidades.length) {
    return {
      pregunta: "¿Es cierto que usted declara a pedido de la parte que lo ofreció?",
      objetable: false,
      motivo: null,
      explicacion: `Pregunta sugestiva y cerrada: admisible en ${V.contraexamen}.`,
      respuesta: "Sí, me citaron para declarar.",
      intencion: "Sugerir que el testigo no es imparcial.",
      estadoTestigo: estado,
      efecto: { conviccion: -2 },
    };
  }
  const deb = t.debilidades[n % t.debilidades.length];
  if (errar) {
    const otra = t.debilidades[(n + 1) % t.debilidades.length];
    // Con una sola debilidad, la compuesta repetiría la misma afirmación.
    const hostil = otra === deb || Math.random() < 0.5;
    return hostil
      ? {
          pregunta: `Usted nos está mintiendo, ¿no es cierto que ${minus(sinPunto(deb))}?`,
          objetable: true,
          motivo: "hostigante",
          explicacion: "Acusar al testigo de mentir es argumentativo y hostigante: se discute con el testigo en lugar de preguntar.",
          respuesta: "No estoy mintiendo.",
          intencion: "Presionar al testigo para desestabilizarlo.",
          estadoTestigo: "a la defensiva",
          efecto: { conviccion: -2 },
        }
      : {
          pregunta: `¿Es cierto que ${minus(sinPunto(deb))} y además que ${minus(sinPunto(otra))}?`,
          objetable: true,
          motivo: "compuesta",
          explicacion: "Pregunta compuesta: contiene dos afirmaciones y el testigo no puede responder con claridad a ambas.",
          respuesta: "Sí... bueno, en parte.",
          intencion: "Acumular dos debilidades en una sola respuesta.",
          estadoTestigo: "incómodo",
          efecto: { conviccion: -4 },
        };
  }
  return {
    pregunta: `¿Es cierto que ${minus(sinPunto(deb))}?`,
    objetable: false,
    motivo: null,
    explicacion: `Pregunta sugestiva y cerrada: admisible en ${V.contraexamen}.`,
    respuesta: azar(["Sí.", "Sí, es así.", "Sí, pero eso no cambia lo que vi."]),
    intencion: "Exponer una debilidad del testigo.",
    estadoTestigo: "incómodo",
    efecto: { conviccion: -6 },
  };
}

export function demoAlegatoUsuario(req: TurnoRequest): AlegatoUsuario {
  const texto = req.texto ?? "";
  const palabras = texto.split(/\s+/).filter(Boolean).length;
  const citas = extraerCitas(texto, req.caso.normas, fuenteDe(req.catedra));
  const verificadas = citas.filter((c) => c.estado === "verificada").length;
  const nombresPrueba = [...req.caso.testigos.map((t) => t.nombre.split(" ").slice(-1)[0]), ...req.caso.prueba.map((p) => p.id)];
  const anclajes = nombresPrueba.filter((n) => texto.toLowerCase().includes(n.toLowerCase())).length;
  const pide = segun(/\b(solicito|solicitamos|pido|pedimos|requiero|condene|absuelva|haga lugar|rechace)\b/i, /\b(solicito|solicitamos|pido|pedimos|requiero|condene|absuelva|haga lugar|rechace|estime|desestime|declare)\b/i).test(texto);
  const paso = req.paso as Extract<TurnoRequest["paso"], { kind: "alegato" }>;

  let conv = 0;
  conv += clamp(Math.round(palabras / 25), 0, 6);
  conv += Math.min(verificadas, 3) * 2;
  conv += Math.min(anclajes, 4) * (paso.momento === "cierre" ? 2 : 1);
  conv += pide ? 3 : -2;
  if (palabras < 25) conv -= 5;
  const faltas: string[] = [];
  if (!pide) faltas.push("cerrá con un pedido concreto al tribunal");
  if (verificadas === 0) faltas.push("fundá el pedido en normas concretas del caso");
  if (paso.momento === "cierre" && anclajes < 2) faltas.push("anclá cada afirmación en un testimonio o documento producido");
  if (palabras < 60) faltas.push("desarrollá más la teoría del caso");
  const excedido = /excedi[óo]/i.test(req.oratoria ?? "");
  if (excedido) conv -= 3;
  const efectoConv = clamp(conv, -10, 20);
  const v = calidadAlegato(efectoConv, faltas);
  return {
    observacion: palabras < 20
      ? "El tribunal advierte que el alegato fue sumamente escueto."
      : excedido
        ? "El tribunal le recuerda que debe ajustarse al tiempo asignado."
        : null,
    efecto: { conviccion: efectoConv, credibilidad: citas.some((c) => c.estado === "fuera_de_base") ? -3 : excedido ? -2 : 2 },
    calidad: v.calidad,
    porque: v.porque,
    mentor:
      req.modo === "guiado"
        ? faltas.length
          ? `Para mejorar: ${faltas.slice(0, 2).join(" y ")}.`
          : "Alegato sólido: tiene pedido, normas y anclaje en la prueba."
        : null,
  };
}

export function demoAlegatoRival(req: TurnoRequest): AlegatoRival {
  registrarNombresPropios(req.caso);
  const paso = req.paso as Extract<TurnoRequest["paso"], { kind: "alegato" }>;
  const parte = paso.parte;
  const lado = req.caso.partes[parte];
  const rival = rivalPorId(req.rivalId);
  // El rival cita solo normas que su propia estrategia invoca (teoría, claves y pretensión).
  const fuente = fuenteDe(req.catedra);
  const porId = fuente?.normasPorId ?? NORMAS_POR_ID;
  const propias = extraerCitas(`${lado.teoria} ${lado.claves.join(" ")} ${lado.pretension}`, req.caso.normas, fuente)
    .filter((c) => c.estado === "verificada" && c.normaId && porId[c.normaId])
    .map((c) => porId[c.normaId!]);
  const normas = propias.slice(0, 3).map((n) => etiquetaNorma(n).replace("Art.", "art."));
  const testigos = req.caso.testigos.filter((t) => t.ofrecidoPor === parte).map((t) => t.nombre);
  const docs = req.caso.prueba.filter((p) => p.ofrecidaPor === parte || p.ofrecidaPor === "comun").map((p) => p.titulo.toLowerCase());
  const texto =
    paso.momento === "apertura"
      ? `Señoría: ${lado.teoria} Lo vamos a demostrar con el testimonio de ${testigos.join(" y ") || "los testigos"} y con ${docs.slice(0, 2).join(" y ")}. Por eso, al finalizar esta audiencia, vamos a pedir ${minus(sinPunto(lado.pretension))}.`
      : `Señoría: la prueba producida en esta audiencia confirma lo que anticipamos. ${lado.teoria} Así lo indican ${docs.slice(0, 2).join(" y ")}, y lo ratificaron los testimonios que escuchamos. ${normas.length ? `Conforme ${normas.join(", ")}, solicitamos` : "Por lo expuesto, solicitamos"} ${minus(sinPunto(lado.pretension))}.`;
  return { texto, efecto: { conviccion: -(6 + rival.nivel * 2) } };
}

/* ------------------------------ Evaluación ------------------------------ */

export function demoEvaluacion(input: {
  caso: Caso;
  parteUsuario: Parte;
  juezId: string;
  acta: EntradaActa[];
  stats: Record<string, number>;
  conviccion: number;
  credibilidad: number;
  escena?: string;
  dimensionesEscena?: Dimension[];
  teoria?: TeoriaEvaluar[];
}): Evaluacion {
  registrarNombresPropios(input.caso);
  const s = (k: string) => input.stats[k] ?? 0;
  const propias = input.acta.filter((e) => e.hablante === input.parteUsuario);
  const alegatos = propias.filter((e) => e.tipo === "alegato");
  const preguntas = propias.filter((e) => e.tipo === "pregunta");
  const largo = alegatos.reduce((acc, a) => acc + a.texto.split(/\s+/).length, 0);
  const favor = input.parteUsuario === "A" ? input.conviccion : -input.conviccion;
  const p = (v: number) => clamp(Math.round(v), 1, 5);
  const cita = (xs: EntradaActa[]) => (xs[0] ? `"${xs[0].texto.slice(0, 140)}${xs[0].texto.length > 140 ? "…" : ""}"` : "Sin intervenciones de este tipo.");

  // La teoría del caso se mide por lo que quedó acreditado en el mapa, no por la extensión de los alegatos.
  const teoria = input.escena ? undefined : input.teoria?.length ? input.teoria : undefined;
  const n = teoria?.length ?? 0;
  const acreditadas = teoria?.filter((x) => x.estado === "acreditada") ?? [];
  const caidas = teoria?.filter((x) => x.estado === "caida") ?? [];
  const alegadas = teoria?.filter((x) => x.alegada) ?? [];
  const nums = (xs: TeoriaEvaluar[]) => unir(xs.map((x) => String(x.numero)));
  const dimTeoria: Evaluacion["dimensiones"][number] = teoria
    ? {
        id: "teoria",
        puntaje: p(1 + (3 * acreditadas.length) / n + alegadas.length / n - caidas.length * 0.5),
        evidencia: `Acreditaste ${acreditadas.length} de ${n} proposiciones${acreditadas.length ? ` (${acreditadas.length === 1 ? "la" : "las"} ${nums(acreditadas)})` : ""}${
          caidas.length ? `; ${caidas.length === 1 ? `la ${nums(caidas)} se cayó` : `las ${nums(caidas)} se cayeron`}` : ""
        }. En el alegato final sostuviste ${alegadas.length} de ${n}.`,
        mejora: (() => {
          const caida = caidas[0];
          const fragil = teoria.find((x) => x.estado === "fragil");
          const sinAlegar = teoria.find((x) => !x.alegada);
          if (caida) return `La proposición ${caida.numero} se cayó: preparala con prueba que resista el ${V.contraexamen} o reformulala sobre lo que sí podés probar.`;
          if (fragil) return `La proposición ${fragil.numero} quedó frágil: buscale un segundo respaldo (otro testigo o un documento) antes de alegarla.`;
          if (sinAlegar) return `En el cierre recorré cada proposición con la prueba que la sostuvo: la ${sinAlegar.numero} no apareció en tu alegato final.`;
          return "Repetí tu tema del caso en una frase al abrir y al cerrar.";
        })(),
      }
    : { id: "teoria", puntaje: p(2 + favor / 30 + (largo > 150 ? 1 : 0)), evidencia: cita(alegatos), mejora: "Repetí tu tema del caso en una frase al abrir y al cerrar." };

  const dims: Evaluacion["dimensiones"] = [
    dimTeoria,
    { id: "directo", puntaje: p(4 - s("sugestivasEnDirecto") - s("compuestas") * 0.5), evidencia: cita(preguntas), mejora: "Empezá cada pregunta del directo con qué, cómo, cuándo o describa." },
    { id: "contra", puntaje: p(4 - s("abiertasEnContra")), evidencia: cita(preguntas.slice(-1)), mejora: `En ${V.contraexamen}, una afirmación por pregunta y pedí confirmación.` },
    { id: "objeciones", puntaje: p(2 + s("objecionesAcertadas") * 1.2 - s("objecionesErradas") * 0.7 - s("objecionesPerdidas") * 0.5), evidencia: s("objecionesAcertadas") ? `${s("objecionesAcertadas")} objeciones admitidas.` : "No hubo objeciones acertadas.", mejora: "Escuchá cada pregunta de la contraparte pensando: ¿sugiere la respuesta?, ¿son dos preguntas?" },
    { id: "fundamentacion", puntaje: p(1 + s("citasVerificadas") * 0.8 - s("citasFueraDeBase") * 0.5), evidencia: cita(alegatos.slice(-1)), mejora: "Citá artículo y cuerpo legal, y explicá por qué se aplica al hecho probado." },
    { id: "persuasion", puntaje: p(2 + (largo > 120 ? 1 : 0) + (input.credibilidad > 70 ? 1 : 0) + (favor > 20 ? 1 : 0) - Math.min(2, s("muletillas") / 3) - s("alegatosExcedidos") * 0.5), evidencia: cita(alegatos.slice(-1)), mejora: s("muletillas") >= 3 ? "Reemplazá las muletillas por pausas: una pausa breve también persuade." : "Cerrá con un pedido concreto y breve." },
  ];
  if (input.dimensionesEscena) {
    for (const d of dims) {
      if (!input.dimensionesEscena.includes(d.id)) {
        d.puntaje = 3;
        d.evidencia = "No se ejercitó en esta escena.";
        d.mejora = "Practicala en otra escena o en una audiencia completa.";
      }
    }
  }

  // El tribunal decide por lo que se probó: el mapa corrige la convicción acumulada.
  const ajuste = teoria ? 8 * (acreditadas.length - caidas.length) - 4 * (n - acreditadas.length - caidas.length) : 0;
  const favorFinal = favor + ajuste;
  const otra: Parte = input.parteUsuario === "A" ? "B" : "A";
  const penal = input.caso.fuero === "penal";
  // En penal no hay fallo parcial: si la acusación no alcanza la certeza, se absuelve.
  const resultado: "A" | "B" | "parcial" = favorFinal > 12 ? input.parteUsuario : favorFinal < -12 ? otra : penal ? "B" : "parcial";
  const f = FUEROS[input.caso.fuero];
  const juez = juezPorId(input.juezId);
  const duda = input.caso.normas.includes("CPPF-11") ? "art. 11 CPPF" : input.caso.normas.includes("CPPN-3") ? "art. 3 CPPN" : "";
  const jurado = ES_SV && penal && input.caso.tribunal === "jurado";
  const decision = penal
    ? resultado === "A"
      ? `condenar a ${input.caso.partes.B.nombre}`
      : `absolver a ${input.caso.partes.B.nombre}`
    : !ES_SV
      ? resultado === "A"
        ? "hacer lugar a la demanda"
        : resultado === "B"
          ? "rechazar la demanda"
          : "hacer lugar parcialmente a la demanda"
      : input.caso.fuero === "laboral"
        ? resultado === "A"
          ? `condenar a ${input.caso.partes.B.nombre} al pago de lo reclamado`
          : resultado === "B"
            ? `absolver a ${input.caso.partes.B.nombre}`
            : `condenar a ${input.caso.partes.B.nombre} solo por lo acreditado`
        : resultado === "A"
          ? "estimar la demanda"
          : resultado === "B"
            ? "desestimar la demanda"
            : "estimar parcialmente la demanda";
  const noProbadas = teoria?.filter((x) => x.estado !== "acreditada") ?? [];
  const hechos = teoria
    ? ` ${acreditadas.length ? `Se tiene por acreditado ${unir(acreditadas.map((x) => `que ${minus(sinPunto(x.texto))}`))}.` : `No se tiene por acreditado ninguno de los hechos que sostuvo la ${f.partes[input.parteUsuario].toLowerCase()}.`}${
        acreditadas.length && noProbadas.length ? ` En cambio, la prueba no alcanzó para tener por cierto ${noProbadas.map((x) => `que ${minus(sinPunto(x.texto))}`).join(" ni ")}.` : ""
      }`
    : "";
  const encabezado = `${f.audiencia}, ${input.caso.caratula}.`;
  // El jurado solo existe en la edición de El Salvador; cada edición redacta su fallo penal.
  const sentencia = jurado
    ? `${encabezado} Concluida la deliberación, el presidente del jurado lee el veredicto: por mayoría de votos, el jurado declara a ${input.caso.partes.B.nombre} ${resultado === "A" ? "culpable" : "inocente"} del delito que se le imputa. El jurado decide por íntima convicción y no expresa sus razones; ${conArticulo(juez.nombre)} dictará la sentencia ${resultado === "A" ? "después de oír a las partes sobre la pena" : "absolutoria"}.${hechos ? ` Lectura docente de la prueba:${hechos}` : ""} (Resolución generada en modo demostración.)`
    : ES_SV && penal
      ? `${encabezado} En nombre de la República de El Salvador, ${conArticulo(juez.nombre)} pronuncia el fallo: ${decision}.${hechos} ${
          resultado === "A"
            ? "La valoración conjunta de la prueba, según las reglas de la sana crítica, permite tener por acreditada la acusación con la certeza que exige una condena."
            : "La prueba no alcanzó la certeza necesaria para condenar: en caso de duda se resuelve lo más favorable al imputado (art. 7 CPP)."
        } (Resolución generada en modo demostración.)`
      : penal
        ? `${encabezado} Oídas las partes y producida la prueba, ${conArticulo(juez.nombre)} resuelve ${decision}.${hechos} ${
            resultado === "A"
              ? "La valoración conjunta de la prueba, conforme las reglas de la sana crítica, permite tener por acreditada la acusación con la certeza que exige una condena."
              : `La prueba no alcanzó la certeza que exige una condena: en caso de duda se está a lo más favorable al imputado${duda ? ` (${duda})` : ""}.`
          } (Resolución generada en modo demostración.)`
        : `${encabezado} Oídas las partes y producida la prueba, ${conArticulo(juez.nombre)} resuelve ${decision}${decision.endsWith(".") ? "" : "."}${hechos} ${
          resultado === "parcial"
            ? "La prueba rendida no permitió formar convicción plena sobre todos los hechos controvertidos, por lo que la pretensión prospera solo en la medida de lo acreditado."
            : `La valoración conjunta de la prueba, ${segun("conforme", "según")} las reglas de la sana crítica, favorece la posición de la ${f.partes[resultado].toLowerCase()}.`
        } (Resolución generada en modo demostración.)`;

  const patrones: PatronId[] = [];
  if (largo > 0 && !/\b(testig\w*|testimonio\w*|declar\w*|D\d|documentos?|pericias?|peritajes?|informes?)\b/i.test(alegatos.map((a) => a.texto).join(" "))) patrones.push("alegato_sin_prueba");

  const fortalezas: string[] = [];
  const mejoras: string[] = [];
  // En una escena solo se valoran las dimensiones que se ejercitaron.
  const relevantes = input.dimensionesEscena ? dims.filter((d) => input.dimensionesEscena!.includes(d.id)) : dims;
  const orden = [...relevantes].sort((a, b) => b.puntaje - a.puntaje);
  const nombres: Record<Dimension, string> = { teoria: "teoría del caso", directo: V.examenDirecto, contra: V.contraexamen, objeciones: "objeciones", fundamentacion: "fundamentación jurídica", persuasion: "persuasión" };
  const dimension = (id: Dimension) => (id === "objeciones" ? "las objeciones" : `${["teoria", "fundamentacion", "persuasion"].includes(id) ? "la" : "el"} ${nombres[id]}`);
  orden.slice(0, 2).forEach((d, i) =>
    fortalezas.push(
      i === 0
        ? `Tu mejor dimensión fue ${dimension(d.id)} (${d.puntaje}/5).`
        : `También ${d.id === "objeciones" ? "se destacaron" : "se destacó"} ${dimension(d.id)} (${d.puntaje}/5).`,
    ),
  );
  orden.slice(-2).forEach((d) => mejoras.push(`${nombres[d.id][0].toUpperCase()}${nombres[d.id].slice(1)}: ${d.mejora}`));

  if (input.escena) {
    return {
      sentencia: {
        resultado: "parcial",
        texto: `${juez.nombre}, sobre la escena "${input.escena}": ${favor > 8 ? "la intervención fue eficaz y ordenada; el tribunal tomó nota de los puntos que favorecen a su parte." : favor >= 0 ? "la intervención fue correcta, aunque podría haber sido más incisiva y mejor anclada en la prueba." : "la intervención no logró mover la convicción del tribunal; revise la técnica y el anclaje en la prueba."} (Devolución generada en modo demostración.)`,
      },
      dimensiones: dims,
      fortalezas: orden[0] && orden[0].puntaje >= 3 ? [`Tu ${nombres[orden[0].id]} en esta escena: ${orden[0].puntaje}/5.`] : ["Completaste la escena: repetirla es la forma más rápida de fijar la técnica."],
      aMejorar: orden.slice(-1).map((d) => `${nombres[d.id][0].toUpperCase()}${nombres[d.id].slice(1)}: ${d.mejora}`),
      patrones,
      resumen: "Escena evaluada en modo demostración. Repetila para consolidar la técnica o pasá a una audiencia completa.",
    };
  }
  return {
    sentencia: { resultado, texto: sentencia },
    dimensiones: dims,
    fortalezas,
    aMejorar: mejoras,
    patrones,
    resumen: "Evaluación calculada en modo demostración a partir de las estadísticas de la audiencia. Con la IA activada, el análisis es cualitativo y cita tus intervenciones.",
  };
}
