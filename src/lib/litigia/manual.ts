import { V, mayuscula, segun, ES_SV } from "../edicion";
import { LIMITE_PREGUNTAS, MOTIVOS, MOTIVOS_LISTA } from "../procedimiento";
import { NOMBRE_PRODUCTO } from "../producto";
import { TIEMPO_ALEGATO } from "../oratoria";

/**
 * Lo que LitigIA sabe de la plataforma. Lo usa el motor local (sin IA) para responder y va entero en el prompt
 * cuando hay IA, así las dos explican lo mismo. Si cambia una pantalla, se corrige acá.
 */

export interface Enlace {
  href: string;
  rotulo: string;
}

export interface Tema {
  id: string;
  titulo: string;
  /** Palabras con las que alguien pregunta por el tema (sin tildes, en minúscula). */
  claves: string[];
  texto: string;
  enlace?: Enlace;
}

/** Como en src/lib/supabase.ts, que no se importa acá porque es solo del navegador y este archivo también lo usa el servidor. */
const cuentasDisponibles = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

const nombresMotivos = MOTIVOS_LISTA.map((m) => `«${MOTIVOS[m].nombre.toLowerCase()}»`);
const motivos = `${nombresMotivos.slice(0, -1).join(", ")} y ${nombresMotivos.at(-1)}`;

export const TEMAS: Tema[] = [
  {
    id: "que-es",
    titulo: `Qué es ${NOMBRE_PRODUCTO}`,
    claves: ["plataforma", "simulador", "de que se trata", "para que sirve esto", "para que sirve la plataforma", NOMBRE_PRODUCTO.toLowerCase()],
    texto: `${NOMBRE_PRODUCTO} es un simulador de audiencias orales para estudiantes de Derecho. Litigás casos ficticios ${segun("de los fueros laboral, civil y penal", "de las materias laboral, civil y penal")} frente a un tribunal, una contraparte y testigos simulados. Los testigos son de ficha cerrada: solo saben lo que dice su declaración. Al terminar, recibís un informe con la sentencia, una rúbrica por dimensión y los momentos clave.`,
  },
  {
    id: "empezar",
    titulo: "Por dónde empezar",
    claves: ["empezar", "empiezo", "primera vez", "primera audiencia", "arrancar", "arranco", "principiante", "nuevo", "tutorial", "como inicio"],
    texto:
      "Si es tu primera vez, el tutorial jugable te lleva por una audiencia corta en cinco minutos. Después, en Casos elegís un expediente, tu parte y tu rival; pasás a la preparación y, cuando estés listo, entrás a la sala.",
    enlace: { href: "/tutorial", rotulo: "Hacer el tutorial" },
  },
  {
    id: "casos",
    titulo: "Elegir un caso",
    claves: ["caso", "casos", "expediente", "elegir", "cual elijo", "fuero", "materia", "dificultad", "laboral", "civil", "penal"],
    texto: `En Casos están los expedientes, con su ${V.fuero}, su dificultad y la duración estimada. Cada uno indica qué habilidades entrena. ${segun("Los penales siguen el Código Procesal Penal de Tucumán, salvo el caso federal de Paraná, que sigue el Código Procesal Penal Federal (sistema acusatorio).", "Los penales siguen el Código Procesal Penal; uno se juzga ante jurado.")} Si no sabés cuál elegir, el despacho te recomienda uno según tu nivel.`,
    enlace: { href: "/casos", rotulo: "Ver los casos" },
  },
  {
    id: "caso-ia",
    titulo: "Crear un caso con IA",
    claves: ["crear caso", "caso nuevo", "generar caso", "inventar caso", "caso propio"],
    texto:
      "Desde Casos podés pedirle a la IA un expediente ficticio nuevo: hechos, prueba documental y testigos de ficha cerrada. Las normas salen solo de la base verificada del simulador. Necesita que el servidor tenga la IA configurada.",
    enlace: { href: "/casos/nuevo", rotulo: "Crear un caso" },
  },
  {
    id: "preparacion",
    titulo: "La preparación",
    claves: ["preparacion", "preparar", "estrategia", "plan", "antes de entrar", "mi plan", "teoria", "preguntas preparadas", "leer el expediente"],
    texto:
      "Antes de entrar a la sala ves la carátula, elegís tu parte, el formato (audiencia completa o escena corta), la contraparte, el tribunal y el modo. Debajo está el mapa de tu teoría del caso, que podés reescribir con tus palabras, y \"Preparar mi estrategia\": tu teoría en una frase y las preguntas para cada testigo. Con IA, \"Revisar mi estrategia con IA\" te devuelve observaciones. \"Leer el expediente\" abre los hechos, la prueba y las declaraciones.",
  },
  {
    id: "teoria",
    titulo: "Teoría del caso y proposiciones fácticas",
    claves: ["teoria del caso", "proposicion", "proposiciones", "mapa", "acreditada", "fragil", "caida", "pendiente", "discutida"],
    texto:
      "La teoría del caso es la historia que proponés: qué pasó, qué lo prueba y por qué el derecho te da la razón. En la sala se ve como un mapa de proposiciones fácticas. Cada una está pendiente hasta que un testigo o un documento la produce; queda acreditada si se sostiene, frágil (\"Discutida\") si la contraparte la pone en duda y caída si se desacredita tu propia prueba. Lo que se obtiene con una pregunta sugestiva en el directo no acredita.",
  },
  {
    id: "modos",
    titulo: "Modo guiado y modo competencia",
    claves: ["modo", "guiado", "competencia", "ayudas", "mentor", "dificil", "facil"],
    texto:
      "En modo guiado tenés el mentor en vivo, los objetivos de cada examen, las claves del caso y diez segundos para objetar; con IA, además, hasta tres pistas por audiencia. En modo competencia no hay ayudas y tenés cinco segundos para objetar. El modo se elige en la preparación y en Progreso > Preferencias.",
  },
  {
    id: "etapas",
    titulo: "Las etapas de la audiencia",
    claves: ["etapas", "orden", "como es la audiencia", "como es una audiencia", "pasos", "secuencia", "ultima palabra", "veredicto", "sentencia", "audiencia completa"],
    texto: `El tribunal abre la audiencia; cada parte hace su alegato de apertura; luego se recibe la prueba testimonial: cada testigo pasa por el ${V.examenDirecto} de quien lo ofreció y el ${V.contraexamen} de la otra parte. Siguen los alegatos de cierre, la última palabra del imputado en penal y la decisión del tribunal. También podés practicar una sola etapa con "Escena corta".`,
  },
  {
    id: "escena",
    titulo: "Escena corta y repetir un momento",
    claves: ["escena", "escena corta", "poco tiempo", "tres minutos", "repetir", "repetir este momento", "practicar una parte", "solo una etapa"],
    texto:
      "Si tenés poco tiempo, en la preparación elegí el formato \"Escena corta\": practicás una sola etapa del caso, por ejemplo tu alegato de apertura o el examen de un testigo, en unos tres minutos. Desde el informe, \"Repetir este momento\" te lleva a practicar de nuevo una intervención que salió floja.",
  },
  {
    id: "directo",
    titulo: mayuscula(V.examenDirecto),
    claves: ["directo", "examen directo", "interrogatorio directo", "mi testigo", "propio testigo", "preguntas abiertas", "acreditar"],
    texto: `En el ${V.examenDirecto} interrogás a tu testigo. Empezá por acreditarlo (quién es, por qué sabe) y después usá preguntas abiertas: qué, cómo, cuándo, dónde, describa. Una idea por pregunta y nada de sugestivas, que la contraparte puede objetar y que no acreditan. Tenés ${LIMITE_PREGUNTAS.directo} preguntas por testigo, salvo que tu cátedra lo cambie. "Sin más preguntas" cierra el examen; si todavía falta algo de ese testigo, la sala te avisa antes.`,
  },
  {
    id: "contra",
    titulo: mayuscula(V.contraexamen),
    claves: ["contraexamen", "contrainterrogatorio", "contra", "testigo de la otra parte", "preguntas cerradas", "impugnar", "declaracion previa", "contradiccion"],
    texto: `En el ${V.contraexamen} interrogás al testigo de la contraparte con preguntas cerradas y cortas, que se respondan con sí o no, un hecho por pregunta. No preguntes lo que no sabés ni le pidas explicaciones: le devolvés el control. Sirve para fijar lo que te conviene y para mostrar debilidades o contradicciones con su declaración previa. Tenés ${LIMITE_PREGUNTAS.contra} preguntas por testigo, salvo que tu cátedra lo cambie.`,
  },
  {
    id: "gestos",
    titulo: "El estrado y los gestos del testigo",
    claves: ["gesto", "gestos", "estrado", "lenguaje no verbal", "no verbal", "se toca el cuello", "desvia la mirada", "nervioso", "nerviosa", "sena", "senas", "cara del testigo", "dibujo"],
    texto: `Durante cada examen, arriba de la sala ves al testigo en el estrado: su cara y su postura cambian según cómo está (sereno, seguro, nervioso, incómodo, a la defensiva u hostil). Cuando una pregunta toca un punto sensible de su declaración, hace una seña antes de contestar (desvía la mirada, se lleva la mano al cuello, se acomoda, cruza los brazos o busca con la mirada a quien lo propuso) y el acta la deja escrita entre paréntesis. En el ${V.contraexamen}, esa seña te dice dónde insistir; en el ${V.examenDirecto} de tu testigo, te avisa qué punto va a atacar la contraparte. Un testigo nervioso se mueve todo el tiempo: lo que cuenta es el cambio.`,
  },
  {
    id: "objeciones",
    titulo: "Cómo objetar",
    claves: ["objetar", "objecion", "objeciones", "objeto", "ventana", "ha lugar", "no ha lugar", "motivo", "tecla"],
    texto: `Cuando la contraparte pregunta, aparece la ventana de objeción: un instante para leer y después corre el tiempo. Si la pregunta viola una regla, tocá "Objetar" (o la tecla O) y elegí el motivo (o su número). Los motivos son: ${motivos}. Si el tribunal la admite, la pregunta no se responde y ganás convicción y credibilidad; una objeción rechazada te resta cinco puntos de credibilidad. Debajo de cada resolución se puede desplegar su fundamento legal.`,
    enlace: { href: "/guia", rotulo: "Ver objeciones en la Guía" },
  },
  {
    id: "alegatos",
    titulo: "Alegatos de apertura y de cierre",
    claves: ["alegato", "alegatos", "apertura", "cierre", "clausura", "alegar", "conclusion", "estructura", "tiempo"],
    texto: `En la apertura anunciás tu teoría y lo que vas a probar, sin argumentar todavía. En el cierre conectás cada proposición acreditada con la prueba que la sostiene y con la norma, y le decís al tribunal qué tiene que resolver. Tenés ${TIEMPO_ALEGATO.apertura / 60} minutos para la apertura y ${TIEMPO_ALEGATO.cierre / 60} para el cierre, salvo que tu cátedra los cambie. En modo guiado, mientras escribís, la sala marca qué partes de la estructura cubriste y qué proposiciones anunciaste.`,
  },
  {
    id: "citas",
    titulo: "Citar normas",
    claves: ["citar", "cita", "norma", "normas", "articulo", "ley", "codigo", "jurisprudencia", "fallo", "verificada", "fuera de base"],
    texto:
      "Las citas se verifican contra la base del caso: una cita puede quedar verificada, fuera de base (no está en la base) o no pertinente (existe pero no corresponde al caso). Citá el artículo con su cuerpo normativo. Las normas del caso están en la pestaña Normas del expediente. \"Norma exacta\", en Entrenamiento, ejercita esta habilidad.",
  },
  {
    id: "medidores",
    titulo: "Convicción, credibilidad y tablero",
    claves: ["conviccion", "credibilidad", "balanza", "tablero", "medidores", "puntaje de la audiencia", "a tu favor", "en contra"],
    texto:
      "La convicción va de −100 a 100 y muestra hacia dónde se inclina el tribunal: el número positivo es a tu favor. La credibilidad mide cuánto te cree el tribunal; baja con objeciones infundadas y con preguntas mal planteadas. En el Tablero ves por qué se movió la balanza en cada momento.",
  },
  {
    id: "ayudas",
    titulo: "Mentor, objetivos y pistas",
    claves: ["pista", "pistas", "mentor", "objetivos", "ayuda en la sala", "sugerencia", "que pregunto"],
    texto:
      "En modo guiado, el mentor deja notas breves durante la audiencia y, en tus exámenes, la sala muestra qué le falta obtener a tu teoría de ese testigo. Con IA, el botón \"Pista con IA\" sugiere una pregunta y explica por qué: hay tres por audiencia. El mentor se puede silenciar desde Ajustes de la sala.",
  },
  {
    id: "voz",
    titulo: "Voz y modo oral",
    claves: ["voz", "audio", "hablar", "dictar", "microfono", "oral", "sonido", "silenciar"],
    texto:
      "Desde Ajustes de la sala podés hacer que los personajes hablen en voz alta, silenciar los efectos y usar la voz como entrada principal para dictar tus preguntas y alegatos. En los alegatos dichos en voz alta, el informe mide las palabras por minuto y las muletillas.",
  },
  {
    id: "salir",
    titulo: "Salir y retomar",
    claves: ["salir", "salgo", "me voy", "abandonar", "retomar", "pausa", "dejar a medias", "continuar", "en curso", "sin terminar"],
    texto: "Podés salir de la sala con la flecha de arriba a la izquierda: la audiencia queda guardada en este navegador. Para retomarla, entrá al despacho y tocá \"Retomar\".",
    enlace: { href: "/", rotulo: "Ir al despacho" },
  },
  {
    id: "informe",
    titulo: "El informe de la audiencia",
    claves: ["informe", "resultado", "devolucion", "rubrica", "nota", "puntaje", "momentos clave", "experto", "imprimir", "pdf", "repetir", "por que perdi", "por que gane"],
    texto:
      "Al terminar, el informe trae la sentencia, tu devolución y el siguiente paso, la rúbrica de cinco niveles por dimensión (con qué te falta para el nivel siguiente), la oratoria, los momentos clave valorados como brillante, buena, imprecisa o error, y cómo quedó tu teoría del caso. Con IA, \"Cómo lo haría un experto\" reescribe tus momentos más flojos. Cada momento se puede repetir con \"Repetir este momento\", y el informe se imprime o se guarda en PDF.",
  },
  {
    id: "entrenamiento",
    titulo: "Entrenamiento",
    claves: ["entrenamiento", "entrenar", "ejercicio", "ejercicios", "drill", "relampago", "abierta o cerrada", "norma exacta", "practicar"],
    texto:
      "En Entrenamiento hay rondas de dos minutos para practicar entre audiencias: \"Objeción relámpago\" (¿se objeta y por qué motivo?), \"Abierta o cerrada\" (clasificar preguntas al instante) y \"Norma exacta\" (elegir el artículo que corresponde). Suman XP y ajustan tu perfil.",
    enlace: { href: "/entrenamiento", rotulo: "Ir a Entrenamiento" },
  },
  {
    id: "rivales",
    titulo: "Los rivales",
    claves: ["rival", "rivales", "contraparte", "circuito", "desbloquear", "bloqueado", "revancha", "saben de mi", "habitos"],
    texto:
      "El circuito tiene seis litigantes simulados de dificultad creciente; los más exigentes se desbloquean al vencer a los anteriores. Los rivales aprenden tus hábitos: si repetís un error (por ejemplo, no objetar), lo aprovechan en la próxima audiencia. En el despacho ves qué saben de vos.",
    enlace: { href: "/rivales", rotulo: "Ver el circuito" },
  },
  {
    id: "progreso",
    titulo: "Nivel, XP y puntaje de litigante",
    claves: ["nivel", "xp", "experiencia", "puntaje de litigante", "elo", "racha", "logros", "misiones", "subir de nivel", "tomo", "folio"],
    texto: `Cada audiencia y cada ejercicio suman XP, que te hace subir de nivel. El puntaje de litigante sube o baja según el resultado y la dificultad del rival. ${segun("En tu matrícula, el tomo es tu nivel y el folio tu puntaje. ", "")}La racha cuenta los días seguidos de práctica y el despacho propone misiones diarias. En Progreso ves tus dimensiones, la evolución del puntaje, los logros y las preferencias.`,
    enlace: { href: "/progreso", rotulo: "Ver mi progreso" },
  },
  {
    id: "guia",
    titulo: "Guía del litigante",
    claves: ["guia", "reglas", "glosario", "aprender", "teoria", "explicacion", "estudiar"],
    texto: `La Guía del litigante reúne las objeciones con un ejemplo objetable y su versión corregida, con el fundamento legal por ${V.fuero}; qué mide cada nivel de la rúbrica; ${segun("una lección sobre el sistema acusatorio federal; ", "")}y el glosario con buscador.`,
    enlace: { href: "/guia", rotulo: "Abrir la Guía" },
  },
  ...(ES_SV
    ? []
    : [
        {
          id: "acusatorio",
          titulo: "Sistema acusatorio federal",
          claves: ["acusatorio", "cppf", "codigo procesal penal federal", "federal", "parana", "implementacion", "legajo"],
          texto:
            "El Código Procesal Penal Federal (Ley 27.063) organiza un proceso acusatorio: el fiscal investiga y acusa, la defensa contradice y el juez decide sin investigar; la prueba se produce en audiencias orales. Se implementa por jurisdicciones: la Guía tiene una lección con el cronograma, y el caso federal de Paraná se litiga con esas reglas.",
          enlace: { href: "/guia", rotulo: "Ver la lección" },
        },
      ]),
  {
    id: "catedra",
    titulo: "La cátedra (docentes)",
    claves: ["catedra", "docente", "profesor", "curso", "comision", "alumnos", "estudiantes", "ajustar", "configurar", "planilla", "publicar"],
    texto:
      "Con perfil docente, Cátedra permite ajustar el simulador para un curso: técnicas y límites de preguntas, dificultad y rivales, normativa, jurisprudencia y casos. Lo que cambia respecto de la base queda marcado con un punto violeta. En Estudiantes se ven los resultados y el panorama del curso, y se descarga una planilla. Si sos estudiante, también se entra desde el menú con \"¿Sos docente? Abrí la cátedra\".",
    enlace: { href: "/catedra", rotulo: "Abrir la cátedra" },
  },
  {
    id: "cuenta",
    titulo: "Cuenta y progreso guardado",
    claves: ["cuenta", "guardar progreso", "registrarme", "iniciar sesion", "login", "otro dispositivo", "celular", "perdi mi progreso", "borrar"],
    texto: cuentasDisponibles
      ? "El progreso vive en este navegador. Con una cuenta se guarda en la nube y lo seguís en otro dispositivo; desde Cuenta también te inscribís a un curso con el código que te da tu docente."
      : "En esta versión el progreso se guarda en este navegador: si borrás los datos del navegador o cambiás de dispositivo, empezás de nuevo.",
    enlace: cuentasDisponibles ? { href: "/cuenta", rotulo: "Ir a Cuenta" } : undefined,
  },
  {
    id: "ia",
    titulo: "Con IA o en modo demo",
    claves: ["ia", "inteligencia artificial", "claude", "modo demo", "demo", "sin ia", "ia en vivo", "generativa", "modelo"],
    texto:
      "Con la IA configurada en el servidor, Claude interpreta al tribunal, la contraparte y los testigos, redacta la sentencia y la evaluación, y habilita las pistas, la revisión de la estrategia, \"Cómo lo haría un experto\" y la creación de casos. Sin IA, la sala funciona con un motor de demostración que sigue las mismas reglas con respuestas más previsibles. La sala indica \"IA en vivo\" o \"Modo demo\".",
  },
  {
    id: "litigia",
    titulo: "Qué puede hacer LitigIA",
    claves: ["litigia", "quien sos", "que podes hacer", "asistente", "ayudame", "chatbot"],
    texto:
      "Soy LitigIA, la asistente de la plataforma. Te explico cómo se usa cada pantalla, te ayudo con la técnica de litigación y miro lo que estás haciendo para recomendarte el próximo paso. En una audiencia en modo competencia solo te ayudo con la plataforma; la técnica la conversamos al terminar.",
  },
];

/** El manual entero, para el prompt. */
export function manualParaPrompt(): string {
  return TEMAS.map((t) => `## ${t.titulo}\n${t.texto}${t.enlace ? `\nPantalla: ${t.enlace.href}` : ""}`).join("\n\n");
}

/** Rutas a las que LitigIA puede enlazar. */
export const RUTAS: Enlace[] = [
  { href: "/", rotulo: "Despacho" },
  { href: "/casos", rotulo: "Casos" },
  { href: "/casos/nuevo", rotulo: "Crear un caso con IA" },
  { href: "/entrenamiento", rotulo: "Entrenamiento" },
  { href: "/rivales", rotulo: "Rivales" },
  { href: "/progreso", rotulo: "Progreso" },
  { href: "/guia", rotulo: "Guía del litigante" },
  { href: "/tutorial", rotulo: "Tutorial" },
  { href: "/catedra", rotulo: "Cátedra" },
  ...(cuentasDisponibles ? [{ href: "/cuenta", rotulo: "Cuenta" }] : []),
];

/** Una ruta interna conocida, con o sin consulta («/entrenamiento?drill=forma»). */
export const rutaValida = (href: string) => RUTAS.some((r) => r.href === href.split("?")[0]);
