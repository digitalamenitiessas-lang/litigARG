// Contenido de LitigARG (Argentina). La otra edición tiene su propio archivo en src/ediciones/sv/glosario.ts.
/** Glosario para principiantes: se muestra al pasar el cursor o tocar el término. */
export interface Entrada {
  termino: string;
  patron: RegExp;
  definicion: string;
}

const e = (termino: string, patron: RegExp, definicion: string): Entrada => ({ termino, patron, definicion });

export const GLOSARIO: Entrada[] = [
  e("teoría del caso", /teor[íi]a del caso/i, "La historia que cada parte propone al tribunal: qué pasó, qué lo prueba y por qué el derecho le da la razón."),
  e("examen directo", /examen directo|\bdirecto\b/i, "Interrogatorio a tu propio testigo. Se hace con preguntas abiertas para que relate lo que sabe."),
  e("contraexamen", /contraexamen/i, "Interrogatorio al testigo de la otra parte. Se usan preguntas cerradas y cortas para exponer sus debilidades."),
  e("pregunta sugestiva", /sugestivas?/i, "La que sugiere la respuesta (\"¿No es cierto que…?\"). Vedada en el directo, admitida en el contraexamen."),
  e("pregunta capciosa", /capciosas?/i, "La que induce a error o da por probado algo que no lo está."),
  e("pregunta compuesta", /compuestas?/i, "La que contiene dos preguntas en una; el testigo elige qué contestar."),
  e("objeción", /objeci[óo]n(es)?|objet[aá]r?(?![a-zñ])/i, "Pedido al tribunal para que una pregunta no se responda porque viola una regla de litigación."),
  e("ha lugar", /\bha lugar\b/i, "El tribunal acepta la objeción o el pedido. \"No ha lugar\": lo rechaza."),
  e("alegato", /alegatos?/i, "Exposición oral de una parte. El de apertura anuncia la teoría del caso; el final la conecta con la prueba producida."),
  e("vista de causa", /vista de causa/i, "Audiencia en la que se produce la prueba oral ante el tribunal y las partes alegan."),
  e("prueba documental", /prueba documental|documentos?\b/i, "Prueba que consta por escrito: recibos, cartas documento, informes, fotos."),
  e("carga de la prueba", /carga de la prueba/i, "Quién debe probar un hecho: en general, quien lo afirma (art. 377 CPCCN)."),
  e("sana crítica", /sana cr[íi]tica/i, "Método con el que el tribunal valora la prueba: lógica, experiencia y conocimiento científico."),
  e("despido indirecto", /despido indirecto/i, "Cuando el trabajador da por terminado el contrato por una falta grave del empleador (art. 246 LCT)."),
  e("injuria laboral", /injuria/i, "Incumplimiento grave que impide seguir con la relación de trabajo (art. 242 LCT)."),
  e("legítima defensa", /leg[íi]tima defensa/i, "Causa de justificación: agresión ilegítima, medio racional para repelerla y falta de provocación (art. 34 inc. 6 CP)."),
  e("in dubio pro reo", /in dubio pro reo/i, "Ante la duda, se decide a favor del imputado."),
  e("pregunta abierta", /preguntas? abiertas?/i, "La que invita al testigo a relatar: qué, cómo, cuándo, dónde, describa. Es la herramienta del examen directo."),
  e("pregunta cerrada", /preguntas? cerradas?/i, "La que se responde con un dato o con sí o no, sin sugerir cuál. Fija detalles y permite controlar al testigo."),
  e("testigo hostil", /testigos? hostil(es)?/i, "Testigo que se resiste a declarar o se muestra contrario a quien lo presentó. La práctica admite con él preguntas sugestivas aun en el examen directo; en lo penal de Tucumán, con autorización del tribunal (art. 285 CPP Tucumán)."),
  e("acreditar al testigo", /acredita(r|ción)( al| del)? testigo/i, "Primeras preguntas del examen directo: quién es el testigo y por qué sabe lo que va a contar. Le dan credibilidad ante el tribunal."),
  e("declaración anterior", /declaraci[óo]n(es)? (anterior|previa)(es|s)?/i, "Lo que el testigo dijo antes de la audiencia. Sirve para mostrar contradicciones u olvidos; en lo penal de Tucumán puede leerse en el juicio con ese fin (art. 285 CPP Tucumán)."),
  e("hecho controvertido", /hechos? controvertidos?/i, "Hecho que una parte afirma y la otra niega. Sobre esos hechos versa la prueba; los que ambas admiten no necesitan probarse."),
  e("proposición fáctica", /proposici[óo]n(es)? f[áa]cticas?/i, "Afirmación concreta de un hecho que, si se prueba, satisface un elemento de la norma invocada. La teoría del caso se arma con ellas."),
  e("reposición", /reposici[óo]n/i, "Recurso para que el mismo tribunal revise lo que acaba de resolver. En el juicio penal de Tucumán es la vía contra las decisiones de quien preside, como la que resuelve una objeción (art. 273 CPP Tucumán)."),
  e("impugnar al testigo", /impugn\w*/i, "Mostrarle al tribunal que el testigo no es confiable: contradicciones, interés en el caso, mala percepción."),
  e("sistema acusatorio", /sistema acusatorio|acusatori[oa]/i, "Proceso penal en el que el fiscal investiga y acusa, la defensa contradice y el juez decide sin investigar. La prueba se produce en audiencias orales y públicas."),
  e("legajo", /\blegajos?\b/i, "En el sistema acusatorio no hay expediente: cada parte arma su legajo con la prueba que reúne. El tribunal de juicio solo conoce lo que se produce en la audiencia."),
  e("juez de garantías", /juez(a)? de garant[íi]as/i, "Controla la investigación del fiscal y resguarda los derechos del imputado, pero no investiga."),
  e("control de la acusación", /control de (la )?acusaci[óo]n/i, "Audiencia previa al juicio en la que se discute la acusación, se depura la prueba y se decide si el caso va a juicio."),
  e("cesura", /cesura/i, "División del juicio en dos etapas: primero se decide la responsabilidad y, si hay veredicto de culpabilidad, después la pena (art. 283 CPPF)."),
  e("réplica", /r[ée]plicas?\b/i, "Breve respuesta al alegato de la contraparte, después de la discusión final. La última palabra es de la defensa (art. 302 CPPF)."),
  e("cadena de custodia", /cadena de custodia/i, "Registro de quién tuvo cada elemento de prueba desde que se secuestró, para asegurar que es el mismo y que no se alteró."),
  e("requisa", /requisas?\b/i, "Revisión de una persona, sus efectos o su vehículo. Sin orden judicial solo procede ante circunstancias previas y objetivas (art. 138 CPPF)."),
];

export interface Fragmento {
  texto: string;
  entrada?: Entrada;
}

/** Divide el texto marcando la primera aparición de cada término. */
export function fragmentar(texto: string): Fragmento[] {
  let fragmentos: Fragmento[] = [{ texto }];
  const usadas = new Set<string>();
  for (const entrada of GLOSARIO) {
    if (usadas.has(entrada.termino)) continue;
    const nuevos: Fragmento[] = [];
    let hecho = false;
    for (const f of fragmentos) {
      if (hecho || f.entrada) {
        nuevos.push(f);
        continue;
      }
      const m = f.texto.match(entrada.patron);
      if (!m || m.index === undefined) {
        nuevos.push(f);
        continue;
      }
      const antes = f.texto.slice(0, m.index);
      const medio = m[0];
      const despues = f.texto.slice(m.index + medio.length);
      if (antes) nuevos.push({ texto: antes });
      nuevos.push({ texto: medio, entrada });
      if (despues) nuevos.push({ texto: despues });
      hecho = true;
      usadas.add(entrada.termino);
    }
    fragmentos = nuevos;
  }
  return fragmentos;
}
