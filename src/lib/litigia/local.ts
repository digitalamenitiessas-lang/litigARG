import { normalizar } from "../analisis";
import { V } from "../edicion";
import { EJEMPLOS_OBJECION } from "../fundamentos";
import { GLOSARIO } from "../glosario";
import { MOTIVOS, MOTIVOS_LISTA } from "../procedimiento";
import { NOMBRE_ESTADO, apellido } from "../teoria";
import type { Consejo } from "./consejos";
import { TEMAS, type Enlace, type Tema } from "./manual";
import type { Vistazo } from "./vistazo";

/**
 * LitigIA sin IA: responde con el manual, el glosario, los motivos de objeción y lo que ve en pantalla.
 * No conversa con libertad, pero no inventa: todo sale de contenido revisado.
 */

export interface Respuesta {
  texto: string;
  enlaces: Enlace[];
}

const r = (texto: string, enlaces: (Enlace | undefined)[] = []): Respuesta => ({ texto, enlaces: enlaces.filter((e): e is Enlace => Boolean(e)) });

const tiene = (q: string, ...patrones: RegExp[]) => patrones.some((p) => p.test(q));

const AHORA = /\b(que (hago|hacer|me conviene|conviene|deberia|debo|sigo|pregunto|le pregunto|practico|me recomendas|recomendas|puedo hacer)|como sigo|recomend|ayudame|ayuda|trabad|perdid[oa]|siguiente paso|proximo paso|por donde (sigo|empiezo|arranco)|que sigue|y ahora|no entiendo)/;

/** Qué se hace en cada pantalla, para «¿qué hago acá?» cuando no hay un consejo puntual. */
const AYUDA: Partial<Record<Vistazo["pantalla"], string>> = {
  despacho:
    "El despacho reúne lo del día: arriba, tu próxima audiencia recomendada con «Entrar a la sala» (o una escena de tres minutos si tenés poco tiempo); después, las misiones de hoy, «Para mejorar» con tu dimensión más floja, lo que tus rivales saben de vos y el libro de audiencias con tus informes.",
  casos: `Elegí un expediente: cada carátula muestra el ${V.fuero}, la dificultad, la duración y qué habilidades entrena. Al abrirlo pasás a la preparación, donde elegís tu parte, el rival y el formato.`,
  "caso-nuevo": `Describí qué caso querés (${V.fuero}, tema, dificultad) y la IA redacta un expediente ficticio con hechos, prueba y testigos de ficha cerrada. Las normas salen de la base verificada.`,
};
const TEMA_DE: Partial<Record<Vistazo["pantalla"], string>> = {
  preparacion: "preparacion",
  informe: "informe",
  entrenamiento: "entrenamiento",
  rivales: "rivales",
  progreso: "progreso",
  guia: "guia",
  catedra: "catedra",
  cuenta: "cuenta",
  otra: "que-es",
};

function ayudaPantalla(v: Vistazo): Respuesta {
  const propia = AYUDA[v.pantalla];
  if (propia) return r(propia);
  const tema = TEMAS.find((t) => t.id === (TEMA_DE[v.pantalla] ?? "que-es"))!;
  return r(tema.texto, [tema.enlace]);
}
const COMO_VOY = /\b(como (va|voy|vengo|estoy)|mi teoria|el mapa|mis proposiciones|que me falta|que falta)\b/;
const POR_QUE = /\b(por que (perdi|gane|empate|salio|me fue|el tribunal|la sentencia|el fallo)|que paso|como me fue)\b/;
const DEFINICION = /\b(que (es|son|significa|quiere decir)|definicion|significado|a que se (llama|refiere)|explicame|explica)\b/;
const OBJECION = /\b(objet|objecion|motivo)/;

/** Raíz gruesa para comparar palabras: «guardo» y «guardar», «rivales» y «rival». */
const raiz = (w: string) => w.slice(0, 5);

/**
 * El tema del manual que mejor coincide. Una clave cuenta entera si aparece tal cual, y algo menos si aparecen sus
 * palabras importantes en otro orden o conjugadas («cómo guardo mi progreso» → «guardar progreso»).
 */
function mejorTema(q: string): { tema: Tema; puntos: number } | null {
  const raices = new Set(q.split(" ").filter((w) => w.length > 2).map(raiz));
  let mejor: { tema: Tema; puntos: number } | null = null;
  for (const tema of TEMAS) {
    let puntos = 0;
    for (const c of tema.claves) {
      const clave = normalizar(c);
      const palabras = clave.split(" ");
      if (new RegExp(`(^| )${clave}( |$)`).test(q)) puntos += palabras.length + 1;
      else {
        const importantes = palabras.filter((w) => w.length > 3);
        if (importantes.length && importantes.every((w) => raices.has(raiz(w)))) puntos += importantes.length;
      }
    }
    if (puntos && (!mejor || puntos > mejor.puntos)) mejor = { tema, puntos };
  }
  return mejor;
}

function motivoNombrado(q: string) {
  return MOTIVOS_LISTA.find((m) => new RegExp(`(^| )${normalizar(MOTIVOS[m].nombre).slice(0, -1)}`).test(q));
}

function ahoraEnSala(v: Vistazo, cs: Consejo[]): Respuesta {
  const s = v.sala!;
  const paso = s.paso;
  const partes: string[] = [];
  const testigo = s.testigo ? apellido(s.testigo) : "el testigo";
  // La última seña del testigo, si la respuesta que la siguió es lo último que pasó en este examen.
  const ultimo = s.sesion.acta.filter((e) => e.paso === s.sesion.pasoIdx && (e.tipo === "pregunta" || e.tipo === "respuesta")).at(-1);
  const sena = ultimo?.tipo === "respuesta" ? ultimo.gesto : undefined;
  if (s.examen && s.examenPropio) {
    const directo = s.examen.tipo === "directo";
    const quedan = Math.max(0, s.limitePreguntas - s.preguntasEnPaso);
    if (sena)
      partes.push(
        directo
          ? `Ojo con lo último: ${testigo} ${sena.texto.charAt(0).toLowerCase()}${sena.texto.slice(1, -1)}. Ese punto lo va a atacar la contraparte; si podés, que lo explique ahora, en tu ${V.examenDirecto}.`
          : `Ojo con lo último: ${testigo} ${sena.texto.charAt(0).toLowerCase()}${sena.texto.slice(1, -1)}. Ahí hay algo: insistí sobre ese punto con otra pregunta cerrada.`,
      );
    if (s.faltan.length)
      partes.push(
        `Todavía no surgió de ${testigo}: ${s.faltan.slice(0, 3).join("; ")}. ${
          directo
            ? "Preguntá por ese hecho con una pregunta abierta (qué, cómo, cuándo, dónde), una idea por vez y sin sugerir la respuesta."
            : "Llevalo con preguntas cerradas, cortas, que solo admitan sí o no; no le pidas explicaciones."
        }`,
      );
    else
      partes.push(
        directo
          ? `De ${testigo} ya obtuviste lo que tu teoría necesitaba. Si no queda nada útil por preguntar, cerrá con «Sin más preguntas»: alargar el examen le da a la contraparte material para el ${V.contraexamen}.`
          : `Ya fijaste lo que te servía de ${testigo}. Cerrá con «Sin más preguntas» antes de que el testigo recupere el control.`,
      );
    partes.push(`Te ${quedan === 1 ? "queda una pregunta" : `quedan ${quedan} preguntas`} en este examen.`);
  } else if (s.examen) {
    partes.push(
      `Ahora pregunta la contraparte. Tu trabajo es escuchar y objetar a tiempo: ${
        s.examen.tipo === "directo" ? "en su directo, atención a las preguntas sugestivas; " : ""
      }también a las compuestas, las capciosas y las que piden opinión al testigo. Si dudás del motivo, dejala pasar: una objeción rechazada cuesta credibilidad.`,
    );
  } else if (paso?.kind === "alegato" && s.turnoPropio) {
    const c = cs.find((x) => x.id.endsWith(":apertura") || x.id.endsWith(":cierre"));
    if (c) partes.push(c.explicacion);
  } else if (paso?.kind === "alegato") {
    partes.push("Ahora alega la contraparte. Escuchá qué proposiciones ataca: es lo que vas a tener que sostener con tu prueba.");
  } else {
    partes.push("Ahora interviene el tribunal. Cuando te toque, la sala te habilita el cuadro para escribir.");
  }
  for (const c of cs) if (!partes.includes(c.explicacion) && partes.length < 3 && !c.id.endsWith(":apertura") && !c.id.endsWith(":cierre")) partes.push(c.explicacion);
  return r(partes.join("\n\n"), cs.map((c) => c.enlace));
}

function comoVoy(v: Vistazo): Respuesta {
  const s = v.sala!;
  const grupos = (["acreditada", "fragil", "pendiente", "caida"] as const)
    .map((estado) => ({ estado, nums: s.mapa.filter((e) => e.estado === estado).map((e) => e.numero) }))
    .filter((g) => g.nums.length);
  const mapa = grupos.map((g) => `${NOMBRE_ESTADO[g.estado].toLowerCase()}: ${g.nums.join(", ")}`).join(" · ");
  const flojas = s.mapa.filter((e) => e.estado === "fragil" || e.estado === "pendiente");
  return r(
    [
      `Tu teoría del caso ahora (${mapa}).`,
      `La convicción del tribunal está en ${s.conviccion > 0 ? "+" : ""}${s.conviccion} y tu credibilidad en ${s.credibilidad}.`,
      flojas.length
        ? `Donde más podés ganar: la proposición ${flojas[0].numero}, «${flojas[0].texto.replace(/[.\s]+$/, "")}». Necesita que algún testigo o documento la produzca y que nadie la desacredite.`
        : "Todas tus proposiciones tienen respaldo: ahora se trata de cuidarlas en el contraexamen de la contraparte y de conectarlas en el cierre.",
    ].join(" "),
  );
}

export function responderLocal(pregunta: string, v: Vistazo, cs: Consejo[]): Respuesta {
  const q = normalizar(pregunta);
  if (!q) return r("Escribime tu pregunta y te ayudo.");

  if (/^(gracias|muchas gracias|genial|perfecto|buenisimo|ok|listo|dale)( |$)/.test(q) && q.split(" ").length <= 4)
    return r("De nada. Acá estoy si necesitás algo más.");
  if (/^(hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal)( |$)/.test(q) && q.split(" ").length <= 4)
    return r(`Hola. ${v.donde.replace(/^Está/, "Te veo")} ${cs[0] ? cs[0].texto : "Preguntame cómo funciona algo de la plataforma o qué te conviene hacer."}`, [cs[0]?.enlace]);

  const enCompetencia = v.asistencia === "plataforma";
  if (enCompetencia && tiene(q, AHORA, COMO_VOY, /\b(pregunto|pregunta le hago|objeto ahora|que le digo)\b/))
    return r(
      "Estás litigando en modo competencia, que es sin ayudas: la técnica y el caso los conversamos cuando termine la audiencia, con el informe a la vista. Mientras tanto, te puedo explicar cómo funciona cualquier parte de la sala.",
    );

  if (v.sala && !enCompetencia && tiene(q, COMO_VOY)) return comoVoy(v);
  if (v.sala && !enCompetencia && tiene(q, AHORA)) return ahoraEnSala(v, cs);

  if (v.informe && tiene(q, POR_QUE, AHORA)) {
    const ev = v.informe.sesion.evaluacion;
    const c = cs.find((x) => x.id.startsWith("informe:"));
    if (ev)
      return r(
        [tiene(q, POR_QUE) ? ev.resumen : "", c?.explicacion ?? "", tiene(q, POR_QUE) ? "En «Momentos clave» ves cada intervención valorada; las marcadas como error se pueden repetir con «Repetir este momento»." : ""]
          .filter(Boolean)
          .join("\n\n"),
        [c?.enlace],
      );
  }

  if (tiene(q, AHORA) || /^(por donde empiezo|que puedo hacer aca|que hago aca)/.test(q)) {
    if (v.audiencias === 0 && !v.docente && /empiez|arranc|primera/.test(q)) {
      const t = TEMAS.find((x) => x.id === "empezar")!;
      return r(t.texto, [t.enlace]);
    }
    if (cs.length) return r(cs.slice(0, 2).map((c) => c.explicacion).join("\n\n"), cs.slice(0, 2).map((c) => c.enlace));
    if (!v.sala) return ayudaPantalla(v);
  }

  // Un motivo de objeción por su nombre: «¿cuándo una pregunta es capciosa?».
  const motivo = motivoNombrado(q);
  if (motivo && (tiene(q, OBJECION, DEFINICION) || /\b(pregunta|cuando)\b/.test(q))) {
    const ej = EJEMPLOS_OBJECION[motivo];
    return r(
      `${MOTIVOS[motivo].nombre}: ${MOTIVOS[motivo].definicion}${
        ej
          ? `\n\nEjemplo objetable (${ej.examen === "directo" ? V.examenDirecto : V.contraexamen}): «${ej.objetable}»\nMejor: «${ej.mejor}»\n${ej.porque}`
          : ""
      }`,
      [{ href: "/guia", rotulo: "Ver objeciones en la Guía" }],
    );
  }

  const tema = mejorTema(q);
  const glosa = GLOSARIO.filter((g) => g.patron.test(pregunta) || g.patron.test(q)).sort((a, b) => b.termino.length - a.termino.length)[0];
  if (glosa && (tiene(q, DEFINICION) || q.split(" ").length <= 4) && !(tema && tema.puntos >= 2 && !tiene(q, DEFINICION))) {
    // La definición del glosario y, si el manual tiene el tema, cómo se aplica en la plataforma.
    const extra = tema && tema.puntos >= 2 ? `\n\n${tema.tema.texto}` : "";
    return r(`${glosa.termino.charAt(0).toUpperCase()}${glosa.termino.slice(1)}: ${glosa.definicion}${extra}`, [tema?.tema.enlace ?? { href: "/guia", rotulo: "Ver el glosario" }]);
  }
  if (tema) return r(tema.tema.texto, [tema.tema.enlace]);
  if (glosa) return r(`${glosa.termino.charAt(0).toUpperCase()}${glosa.termino.slice(1)}: ${glosa.definicion}`, [{ href: "/guia", rotulo: "Ver el glosario" }]);

  return r(
    `No tengo una respuesta precisa para eso. Sin la IA conectada, respondo sobre cómo funciona la plataforma, los términos de la Guía, los motivos de objeción y lo que estás haciendo en pantalla. Probá, por ejemplo, con «¿qué me conviene hacer ahora?» o «¿qué es una pregunta capciosa?».`,
  );
}
