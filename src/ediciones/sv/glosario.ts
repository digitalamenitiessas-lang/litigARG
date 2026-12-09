// Contenido de LitigaSV (El Salvador). La otra edición tiene su propio archivo en src/ediciones/ar/glosario.ts.
/** Glosario para principiantes: se muestra al pasar el cursor o tocar el término. */
export interface Entrada {
  termino: string;
  patron: RegExp;
  definicion: string;
}

const e = (termino: string, patron: RegExp, definicion: string): Entrada => ({ termino, patron, definicion });

export const GLOSARIO: Entrada[] = [
  e("teoría del caso", /teor[íi]a del caso/i, "La historia que cada parte propone al tribunal: qué pasó, qué lo prueba y por qué el derecho le da la razón."),
  e("interrogatorio directo", /interrogatorio directo|\bdirecto\b/i, "Interrogatorio a tu propio testigo. Se hace con preguntas abiertas para que relate lo que sabe."),
  e("contrainterrogatorio", /contrainterrogatorio/i, "Interrogatorio al testigo de la otra parte. Se usan preguntas cerradas y cortas para exponer sus debilidades."),
  e("pregunta sugestiva", /sugestivas?/i, "La que sugiere la respuesta (\"¿No es cierto que…?\"). Vedada en el directo, admitida en el contrainterrogatorio."),
  e("pregunta capciosa", /capciosas?/i, "La que induce a error o da por probado algo que no lo está."),
  e("pregunta compuesta", /compuestas?/i, "La que contiene dos preguntas en una; el testigo elige qué contestar."),
  e("objeción", /objeci[óo]n(es)?|objet[aá]r?(?![a-zñ])/i, "Pedido al tribunal para que una pregunta no se responda porque viola una regla de litigación."),
  e("ha lugar", /\bha lugar\b/i, "El tribunal acepta la objeción o el pedido. \"No ha lugar\": lo rechaza."),
  e("alegato", /alegatos?/i, "Exposición oral de una parte. El de apertura anuncia la teoría del caso; el final la conecta con la prueba producida."),
  e("vista pública", /vista p[úu]blica/i, "Juicio oral del proceso penal: se recibe la prueba ante el tribunal y las partes alegan (arts. 380 a 396 CPP)."),
  e("audiencia probatoria", /audiencia probatoria/i, "Audiencia del proceso civil en la que se practica la prueba y las partes presentan sus alegatos finales (arts. 402 a 417 CPCM)."),
  e("prueba documental", /prueba documental|documentos?\b/i, "Prueba que consta por escrito: recibos, planillas, cartas, informes, fotos."),
  e("carga de la prueba", /carga de la prueba/i, "Quién debe probar un hecho: en general, quien lo alega (art. 1569 CC y art. 321 CPCM)."),
  e("sana crítica", /sana cr[íi]tica/i, "Método con el que el tribunal valora la prueba: lógica, experiencia y conocimiento científico."),
  e("despido de hecho", /despido de hecho/i, "Despido que decide el patrono sin seguir un procedimiento. La ley presume que es sin justa causa (art. 55 CT)."),
  e("responsabilidad patronal", /responsabilidad patronal/i, "Cuando el trabajador termina el contrato por un incumplimiento grave del patrono y cobra como si lo hubieran despedido (art. 53 CT)."),
  e("legítima defensa", /leg[íi]tima defensa/i, "Excluye la responsabilidad penal: agresión ilegítima, necesidad razonable de la defensa y falta de provocación suficiente (art. 27 núm. 2 CP)."),
  e("in dubio pro reo", /in dubio pro reo/i, "Ante la duda, se decide a favor del imputado."),
  e("impugnar al testigo", /impugn\w*/i, "Mostrarle al tribunal que el testigo no es confiable: contradicciones, interés en el caso, mala percepción."),
  e("pregunta abierta", /preguntas? abiertas?/i, "La que invita al testigo a relatar: qué, cómo, cuándo, dónde, describa. Es la herramienta del interrogatorio directo."),
  e("pregunta cerrada", /preguntas? cerradas?/i, "La que se responde con un dato o con sí o no, sin sugerir cuál. Fija detalles y permite controlar al testigo."),
  e("testigo hostil", /testigos? hostil(es)?/i, "Testigo que se resiste a declarar o se muestra contrario a quien lo presentó. Con él se admiten preguntas sugestivas aun en el directo (art. 209 CPP)."),
  e("acreditar al testigo", /acredita(r|ción)( al| del)? testigo/i, "Primeras preguntas del directo: quién es el testigo y por qué sabe lo que va a contar. Le dan credibilidad ante el tribunal."),
  e("declaración anterior", /declaraci[óo]n(es)? (anterior|previa)(es|s)?/i, "Lo que el testigo dijo antes de la audiencia. En el contrainterrogatorio sirve para mostrar contradicciones (art. 367 CPCM)."),
  e("hecho controvertido", /hechos? controvertidos?/i, "Hecho que una parte afirma y la otra niega. Sobre esos hechos versa la prueba; los que ambas admiten no necesitan probarse."),
  e("proposición fáctica", /proposici[óo]n(es)? f[áa]cticas?/i, "Afirmación concreta de un hecho que, si se prueba, satisface un elemento de la norma invocada. La teoría del caso se arma con ellas."),
  e("revocatoria", /revocatoria/i, "Recurso contra lo que el juez resuelve durante la audiencia, por ejemplo una objeción. Lo decide el mismo juez en el acto (arts. 211 CPP y 407 CPCM)."),
  e("íntima convicción", /[íi]ntima convicci[óo]n/i, "Forma en que decide el jurado: vota culpable o inocente sin expresar sus razones (art. 412 CPP)."),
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
