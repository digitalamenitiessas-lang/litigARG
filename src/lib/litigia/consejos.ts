import { DRILL_DE } from "../drills";
import { V } from "../edicion";
import { DIMENSIONES, PATRONES } from "../gamificacion";
import { NOMBRE_ESTADO, apellido } from "../teoria";
import type { Enlace } from "./manual";
import type { Pantalla, Vistazo } from "./vistazo";

/**
 * Lo que LitigIA recomienda según lo que ve. Cada consejo tiene un id estable por situación: una vez mostrado
 * no vuelve a aparecer solo, aunque sigue disponible al abrir el chat.
 */
export interface Consejo {
  id: string;
  /** Breve, para el globo. */
  texto: string;
  /** Más completo, para el chat. */
  explicacion: string;
  enlace?: Enlace;
  /** Puede aparecer sola, sin que la persona pregunte. */
  proactivo: boolean;
}

const lista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);

export function consejos(v: Vistazo): Consejo[] {
  const r: Consejo[] = [];
  const s = v.sala;

  if (s) {
    // En competencia no hay ayudas: LitigIA no comenta la técnica hasta el informe.
    if (v.asistencia === "plataforma") return r;
    const sid = s.sesionId;
    const st = s.stats;
    const paso = s.paso;
    const directo = s.examen?.tipo === "directo";

    if (paso?.kind === "alegato" && s.turnoPropio) {
      if (paso.momento === "apertura")
        r.push({
          id: `${sid}:apertura`,
          texto: "Tu apertura: anunciá tu teoría y con qué prueba vas a acreditar cada proposición. Todavía no argumentes.",
          explicacion:
            "En el alegato de apertura le contás al tribunal qué pasó y qué va a escuchar: presentá tu teoría en una frase, anunciá cada proposición fáctica y decí con qué testigo o documento la vas a acreditar. Los argumentos y la valoración de la prueba quedan para el cierre.",
          proactivo: true,
        });
      else {
        const acreditadas = s.mapa.filter((e) => e.estado === "acreditada").map((e) => String(e.numero));
        const flojas = s.mapa.filter((e) => e.estado !== "acreditada").map((e) => `${e.numero} (${NOMBRE_ESTADO[e.estado].toLowerCase()})`);
        r.push({
          id: `${sid}:cierre`,
          texto: acreditadas.length
            ? `Para el cierre: apoyate en ${acreditadas.length === 1 ? "la proposición" : "las proposiciones"} ${lista(acreditadas)} y decí qué prueba sostiene cada una.`
            : "Para el cierre: decí qué prueba sostiene cada proposición y terminá con un pedido concreto.",
          explicacion: `En el alegato final conectás la prueba producida con cada proposición y con la norma, y terminás con un pedido concreto al tribunal.${acreditadas.length ? ` Acreditaste ${lista(acreditadas)}.` : ""}${flojas.length ? ` Ojo con ${lista(flojas)}: si las afirmás, explicá por qué la prueba alcanza o reconocé el límite.` : ""} Estructura: tema del caso, hechos, prueba, derecho y pedido.`,
          proactivo: true,
        });
      }
    }

    if (s.examenPropio && directo && st.sugestivasEnDirecto >= 2)
      r.push({
        id: `${sid}:sugestivas`,
        texto: `Ya van ${st.sugestivasEnDirecto} preguntas sugestivas en tu ${V.examenDirecto}. Probá empezar con qué, cómo, cuándo o «describa».`,
        explicacion: `Una pregunta sugestiva le pone la respuesta en la boca a tu testigo: la contraparte la puede objetar y, aunque no lo haga, lo que obtenés así no acredita tu proposición. En el ${V.examenDirecto} usá preguntas abiertas: «¿Qué vio esa noche?», «¿Cómo se enteró?», «Describa el lugar».`,
        proactivo: true,
      });

    if (s.examenPropio && !directo && st.abiertasEnContra >= 2)
      r.push({
        id: `${sid}:abiertas`,
        texto: `En el ${V.contraexamen}, preguntas cerradas: con una abierta, el testigo vuelve a contar su versión.`,
        explicacion: `En el ${V.contraexamen} vos afirmás y el testigo confirma: «Usted estaba a diez metros, ¿correcto?». Un hecho por pregunta, nada de «por qué» ni «explique», y no preguntes lo que no sabés.`,
        proactivo: true,
      });

    if (st.compuestas >= 2)
      r.push({
        id: `${sid}:compuestas`,
        texto: "Ojo con las preguntas compuestas: una idea por pregunta.",
        explicacion: "Una pregunta compuesta mete dos preguntas en una y el testigo elige cuál contesta. Si en tu pregunta aparece una «y» o una «o», probablemente sean dos: separalas.",
        proactivo: true,
      });

    if (st.objecionesPerdidas >= 2)
      r.push({
        id: `${sid}:perdidas`,
        texto: `Se te pasaron ${st.objecionesPerdidas} objeciones. Cuando pregunte la contraparte, leé buscando el motivo.`,
        explicacion: `Cuando la contraparte pregunta, mirá tres cosas: si en su ${V.examenDirecto} sugiere la respuesta, si son dos preguntas en una y si da por probado algo que no lo está. «Objeción relámpago», en Entrenamiento, entrena ese reflejo.`,
        enlace: { href: "/entrenamiento?drill=relampago", rotulo: "Objeción relámpago" },
        proactivo: true,
      });

    if (st.objecionesErradas >= 2)
      r.push({
        id: `${sid}:erradas`,
        texto: "Las objeciones rechazadas te cuestan credibilidad: objetá cuando tengas el motivo claro.",
        explicacion: "Cada objeción rechazada te resta cinco puntos de credibilidad. Antes de objetar, nombrá mentalmente el motivo exacto; si dudás, dejala pasar.",
        proactivo: true,
      });

    if (s.examenPropio && s.faltan.length && s.limitePreguntas - s.preguntasEnPaso === 1)
      r.push({
        id: `${sid}:${s.sesion.pasoIdx}:ultima`,
        texto: `Te queda una pregunta con ${s.testigo ? apellido(s.testigo) : "este testigo"} y todavía falta: ${s.faltan[0]}.`,
        explicacion: `Es tu última pregunta en este examen. Usala para lo que más necesita tu teoría: ${s.faltan.slice(0, 2).join("; ")}.${directo ? " Que sea abierta y sobre un solo hecho." : " Que sea cerrada, que solo admita sí o no."}`,
        proactivo: true,
      });

    if (s.credibilidad < 40)
      r.push({
        id: `${sid}:credibilidad`,
        texto: `Tu credibilidad bajó a ${s.credibilidad}. Preguntas limpias y objeciones solo con motivo claro.`,
        explicacion: "La credibilidad baja con objeciones rechazadas y con preguntas mal planteadas. Se recupera con objeciones bien fundadas y preguntas que el tribunal no tenga que corregir.",
        proactivo: true,
      });

    if (s.conviccion <= -30) {
      const flojas = s.mapa.filter((e) => e.estado === "pendiente" || e.estado === "fragil").map((e) => String(e.numero));
      r.push({
        id: `${sid}:conviccion`,
        texto: flojas.length
          ? `El tribunal se inclina en contra. Concentrate en ${flojas.length === 1 ? "la proposición" : "las proposiciones"} ${lista(flojas.slice(0, 3))}.`
          : "El tribunal se inclina en contra. Cuidá tus preguntas y buscá desacreditar la versión contraria.",
        explicacion: `La convicción está en ${s.conviccion}. Lo que más la mueve es acreditar tus proposiciones y desacreditar a los testigos de la contraparte en el ${V.contraexamen}. Mirá el mapa: lo pendiente o frágil es donde más podés ganar.`,
        proactivo: true,
      });
    }
    return r;
  }

  if (v.enCurso && (v.pantalla === "despacho" || v.pantalla === "casos"))
    r.push({
      id: `retomar:${v.enCurso.sesionId}`,
      texto: `Tenés sin terminar la audiencia de ${v.enCurso.caso.titulo}. Podés retomarla donde la dejaste.`,
      explicacion: `La audiencia de ${v.enCurso.caso.titulo} quedó guardada en este navegador, en el mismo punto en que saliste.`,
      enlace: { href: `/sala/${v.enCurso.caso.id}?sesion=${v.enCurso.sesionId}`, rotulo: "Retomar la audiencia" },
      // El despacho ya muestra la tarjeta «Retomar»: ahí no hace falta avisar.
      proactivo: v.pantalla !== "despacho",
    });

  if (v.pantalla === "despacho" && v.audiencias === 0 && !v.docente && !v.enCurso)
    r.push({
      id: "tutorial",
      texto: "¿Primera vez? El tutorial jugable te muestra una audiencia en cinco minutos.",
      explicacion: `El tutorial te lleva por un caso corto con el mentor al lado: alegato de apertura, ${V.examenDirecto}, objeciones, ${V.contraexamen} y alegato final. Después, desde Casos, elegís tu primer expediente completo.`,
      enlace: { href: "/tutorial", rotulo: "Hacer el tutorial" },
      proactivo: true,
    });

  if (v.pantalla === "preparacion" && !v.docente)
    r.push({
      id: "preparacion",
      texto: "Antes de entrar, escribí tu teoría del caso en una frase y prepará dos o tres preguntas para cada testigo tuyo.",
      explicacion:
        "Leé el expediente pensando qué tenés que probar: cada proposición fáctica del mapa necesita un testigo o un documento. En \"Preparar mi estrategia\" escribí tu teoría en una frase y las preguntas para cada testigo propio; en la sala las tenés a mano.",
      proactivo: true,
    });

  if (v.informe?.sesion.evaluacion) {
    const ev = v.informe.sesion.evaluacion;
    const floja = [...ev.dimensiones].sort((a, b) => a.puntaje - b.puntaje)[0];
    if (floja) {
      const drill = DRILL_DE[floja.id];
      r.push({
        id: `informe:${v.informe.sesion.id}`,
        texto: `Lo más flojo de esta audiencia fue ${DIMENSIONES[floja.id].nombre.toLowerCase()} (${floja.puntaje} de 5).${drill ? ` Te sirve «${drill.nombre}».` : ""}`,
        explicacion: `${DIMENSIONES[floja.id].nombre}: ${floja.puntaje} de 5. ${floja.mejora}${drill ? ` Para practicarlo entre audiencias, probá «${drill.nombre}» en Entrenamiento.` : " Podés repetir el momento que peor salió con «Repetir este momento»."}`,
        enlace: drill ? { href: drill.href, rotulo: drill.nombre } : undefined,
        proactivo: true,
      });
    }
  }

  const conPatron: Pantalla[] = ["despacho", "casos", "preparacion", "rivales"];
  if (v.patrones.length && conPatron.includes(v.pantalla)) {
    const p = PATRONES[v.patrones[0]];
    r.push({
      id: `patron:${v.patrones[0]}`,
      texto: `Tus rivales ya saben esto de vos: ${p.texto.charAt(0).toLowerCase()}${p.texto.slice(1)}`,
      explicacion: `Los rivales aprenden tus hábitos y los aprovechan: ${p.texto.charAt(0).toLowerCase()}${p.texto.slice(1)} ${p.consejo}`,
      proactivo: v.pantalla !== "rivales",
    });
  }

  if (v.debil && (v.pantalla === "despacho" || v.pantalla === "entrenamiento" || v.pantalla === "progreso")) {
    const drill = DRILL_DE[v.debil];
    r.push({
      id: `debil:${v.debil}:${v.audiencias}`,
      texto: `Tu punto más flojo es ${DIMENSIONES[v.debil].nombre.toLowerCase()}.${drill ? ` «${drill.nombre}» lo entrena en dos minutos.` : ""}`,
      explicacion: `Tu dimensión más floja hasta ahora es ${DIMENSIONES[v.debil].nombre.toLowerCase()}: ${DIMENSIONES[v.debil].descripcion.charAt(0).toLowerCase()}${DIMENSIONES[v.debil].descripcion.slice(1)}${
        drill
          ? ` Para practicarla entre audiencias, «${drill.nombre}» en Entrenamiento.`
          : " Se entrena litigando: el caso que te recomienda el despacho la exige, y en la Guía ves qué pide cada nivel de la rúbrica."
      }`,
      enlace: drill ? { href: drill.href, rotulo: drill.nombre } : { href: "/guia", rotulo: "Abrir la Guía" },
      proactivo: v.pantalla === "entrenamiento",
    });
  }

  if (v.pantalla === "catedra" && v.docente)
    r.push({
      id: "catedra",
      texto: "Puedo explicarte cómo ajustar el simulador para tu curso o cómo leer los resultados de tus estudiantes.",
      explicacion:
        "En Cátedra cambiás solo lo que difiere de la base: técnicas y límites de preguntas, dificultad y rivales, normativa, jurisprudencia y casos. Lo cambiado queda marcado con un punto violeta. En Estudiantes ves resultados, errores frecuentes y quiénes requieren atención.",
      proactivo: false,
    });

  return r;
}

/** Preguntas de ejemplo para empezar la conversación, según la pantalla. */
export function preguntasSugeridas(v: Vistazo): string[] {
  if (v.sala)
    return v.asistencia === "plataforma"
      ? ["¿Cómo objeto?", "¿Qué mide la convicción?", "¿Cómo salgo sin perder la audiencia?"]
      : ["¿Qué me conviene hacer ahora?", "¿Cuándo tengo que objetar?", "¿Cómo va mi teoría del caso?"];
  const porPantalla: Partial<Record<Pantalla, string[]>> = {
    despacho: v.audiencias ? ["¿Qué me conviene practicar?", "¿Qué saben mis rivales de mí?", "¿Cómo subo de nivel?"] : ["¿Por dónde empiezo?", "¿Cómo es una audiencia?", "¿Qué es la teoría del caso?"],
    casos: ["¿Qué caso me conviene?", "¿Qué es una escena corta?", "¿Puedo crear un caso propio?"],
    "caso-nuevo": ["¿Qué hace la IA con mi pedido?", "¿De dónde salen las normas?"],
    preparacion: ["¿Cómo armo mi teoría del caso?", "¿Qué preguntas preparo?", "¿Guiado o competencia?"],
    informe: ["¿Por qué salió así?", "¿Qué practico ahora?", "¿Qué mide la rúbrica?"],
    entrenamiento: ["¿Qué ejercicio me conviene?", "¿Cuándo una pregunta es sugestiva?"],
    rivales: ["¿Cómo desbloqueo rivales?", "¿Qué saben mis rivales de mí?"],
    progreso: ["¿Cómo subo de nivel?", "¿Qué es el puntaje de litigante?", "¿Qué me conviene practicar?"],
    guia: ["¿Cuándo una pregunta es capciosa?", "¿Qué es una proposición fáctica?"],
    catedra: ["¿Cómo ajusto la dificultad?", "¿Cómo sumo normativa?", "¿Qué veo en Estudiantes?"],
    cuenta: ["¿Para qué sirve la cuenta?", "¿Cómo me inscribo a un curso?"],
  };
  return porPantalla[v.pantalla] ?? ["¿Qué puedo hacer acá?", "¿Por dónde empiezo?"];
}
