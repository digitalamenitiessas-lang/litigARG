// Contenido de LitigaSV (El Salvador). La otra edición tiene su propio archivo en src/ediciones/ar/normas.ts.
import type { CuerpoNormativo, Norma } from "../../lib/types";

/**
 * Base normativa verificable de El Salvador. Cada entrada es una síntesis pedagógica fiel
 * del artículo, no una transcripción literal: la interfaz lo aclara y remite al texto
 * oficial publicado por la Asamblea Legislativa. Ampliarla es agregar entradas acá.
 */
export const CUERPOS: Record<string, { nombre: string; ley: string }> = {
  CN: { nombre: "Constitución de la República", ley: "Decreto Constituyente 38/1983" },
  CT: { nombre: "Código de Trabajo", ley: "D.L. 15/1972" },
  CC: { nombre: "Código Civil", ley: "Código de 1860" },
  CPCM: { nombre: "Código Procesal Civil y Mercantil", ley: "D.L. 712/2008" },
  LPC: { nombre: "Ley de Protección al Consumidor", ley: "D.L. 776/2005" },
  LTTTSV: { nombre: "Ley de Transporte Terrestre, Tránsito y Seguridad Vial", ley: "D.L. 477/1995" },
  LPEAT: { nombre: "Ley de Procedimientos Especiales sobre Accidentes de Tránsito", ley: "D.L. 420/1967" },
  LRDM: { nombre: "Ley de Reparación por Daño Moral", ley: "D.L. 216/2015" },
  CP: { nombre: "Código Penal", ley: "D.L. 1030/1997" },
  CPP: { nombre: "Código Procesal Penal", ley: "D.L. 733/2008" },
  CADH: { nombre: "Convención Americana sobre Derechos Humanos", ley: "ratificada por D.L. 5/1978" },
};

const n = (
  cuerpo: CuerpoNormativo,
  articulo: string,
  titulo: string,
  sintesis: string,
): Norma => ({
  id: `${cuerpo}-${articulo.replace(/\s+/g, "").replace(/\./g, "")}`,
  cuerpo,
  articulo,
  titulo,
  sintesis,
});

export const NORMAS: Norma[] = [
  // ---------------- Constitución y tratados ----------------
  n("CN", "2", "Derecho a la integridad y daño moral",
    "Toda persona tiene derecho a la vida, a la integridad física y moral, a la libertad, a la seguridad, al trabajo, a la propiedad y a ser protegida en la conservación y defensa de esos derechos. Se garantiza el derecho al honor, a la intimidad y a la propia imagen, y se establece la indemnización, conforme a la ley, por daños de carácter moral."),
  n("CN", "11", "Derecho de audiencia",
    "Nadie puede ser privado de la vida, la libertad, la propiedad, la posesión ni de ningún otro derecho sin haber sido antes oído y vencido en juicio con arreglo a las leyes; tampoco puede ser enjuiciado dos veces por la misma causa."),
  n("CN", "12", "Presunción de inocencia",
    "Toda persona a quien se impute un delito se presume inocente mientras no se pruebe su culpabilidad conforme a la ley y en juicio público, en el que se le aseguren todas las garantías necesarias para su defensa. Las declaraciones obtenidas sin la voluntad de la persona carecen de valor."),
  n("CN", "38", "Derechos de los trabajadores",
    "El trabajo se rige por un Código que armoniza las relaciones entre patronos y trabajadores. Entre los derechos que garantiza están el salario mínimo, la jornada diurna de hasta ocho horas diarias y cuarenta y cuatro semanales, el aguinaldo, las vacaciones anuales remuneradas y la indemnización a cargo del patrono que despide sin causa justificada."),
  n("CN", "101", "Defensa de los consumidores",
    "El Estado promueve el desarrollo económico y social, fomenta los sectores de la producción y defiende el interés de los consumidores."),
  n("CADH", "8.2", "Presunción de inocencia y garantías mínimas",
    "Toda persona inculpada de delito tiene derecho a que se presuma su inocencia mientras no se establezca legalmente su culpabilidad. Durante el proceso tiene, en plena igualdad, garantías mínimas, entre ellas la de interrogar a los testigos presentes en el tribunal y obtener la comparecencia de testigos y peritos, y la de no declarar contra sí misma."),

  // ---------------- Laboral (Código de Trabajo) ----------------
  n("CT", "17", "Contrato individual de trabajo",
    "Hay contrato individual de trabajo cuando una persona se obliga a prestar un servicio o a ejecutar una obra bajo la dependencia de otra y a cambio de un salario, cualquiera sea el nombre que le den las partes."),
  n("CT", "18", "Contrato escrito",
    "El contrato debe constar por escrito. Su falta no lo invalida: es una garantía para el trabajador y es imputable al patrono."),
  n("CT", "29", "Obligaciones del patrono",
    "El patrono debe pagar el salario en la forma, cuantía, fecha y lugar que fija el Código (ord. 1.º), inscribir a sus trabajadores en el Seguro Social y cumplir las demás obligaciones del Código y de la Ley del Seguro Social (ords. 10.º y 11.º)."),
  n("CT", "31", "Obligaciones del trabajador",
    "El trabajador debe obedecer las instrucciones relativas a su labor, desempeñar el trabajo con diligencia y eficiencia en la forma, tiempo y lugar convenidos, y observar buena conducta."),
  n("CT", "50", "Terminación sin responsabilidad para el patrono",
    "Enumera las causas por las que el patrono puede terminar el contrato sin responsabilidad; entre ellas, la negligencia reiterada (causal 2.ª), la pérdida de confianza, solo cuando el trabajador desempeña un cargo de dirección, vigilancia, fiscalización u otro de igual importancia y responsabilidad (causal 3.ª), los perjuicios causados por malicia o negligencia grave a los bienes o intereses económicos del patrono (causal 9.ª) y el incumplimiento grave de sus obligaciones (causal 20.ª)."),
  n("CT", "53", "Terminación con responsabilidad para el patrono",
    "El trabajador puede terminar el contrato con responsabilidad para el patrono, entre otras causas, por el incumplimiento o la violación grave de las obligaciones o prohibiciones del patrono (causal 9.ª). En todos esos casos tiene derecho a ser indemnizado como si hubiera sido despedido."),
  n("CT", "55", "Despido de hecho",
    "El contrato termina por despido de hecho. Se presume legalmente que todo despido de hecho es sin justa causa, y también que hubo despido cuando no se deja ingresar al trabajador en su horario. Solo la ley determina las causas que justifican el despido."),
  n("CT", "58", "Indemnización por despido sin causa",
    "En el contrato por tiempo indefinido, el despido sin causa justificada obliga a pagar una indemnización de treinta días de salario básico por cada año de servicio, y proporcionalmente por las fracciones, nunca menor de quince días. Para el cálculo, ningún salario diario puede superar cuatro veces el salario mínimo diario vigente."),
  n("CT", "119", "Salario",
    "Salario es la retribución en dinero que el patrono paga al trabajador por sus servicios. Lo integra todo lo que el trabajador recibe en dinero como retribución, cualquiera sea su forma o denominación; no lo son las sumas ocasionales que se dan por mera liberalidad."),
  n("CT", "161", "Jornada de trabajo",
    "La jornada ordinaria diurna no puede exceder de ocho horas diarias ni de cuarenta y cuatro semanales; la nocturna, de siete horas diarias y treinta y nueve semanales."),
  n("CT", "187", "Vacación proporcional",
    "Si el contrato termina con responsabilidad para el patrono o por despido de hecho sin causa legal, el trabajador tiene derecho a una remuneración por vacación proporcional al tiempo trabajado."),
  n("CT", "202", "Aguinaldo proporcional",
    "Si el contrato termina con responsabilidad para el patrono o por despido de hecho sin causa antes del 12 de diciembre, el trabajador tiene derecho a la parte proporcional del aguinaldo."),
  n("CT", "394", "Oportunidad y forma de las excepciones",
    "Las excepciones pueden oponerse cuando resulte oportuno, siempre en forma expresa. La jurisprudencia exige además que la excepción precise los hechos en que se funda: cuándo, cómo y dónde ocurrieron."),
  n("CT", "410", "Prueba testimonial",
    "El testigo no se interroga leyendo el cuestionario, que solo guía al juez. El juez hace las preguntas que estime necesarias y las partes pueden formular hasta tres preguntas por cada punto de la declaración. El testigo vario o contradictorio en lo principal no hace fe."),
  n("CT", "413", "Falta de contrato escrito",
    "La falta de contrato escrito es imputable al patrono: probada la relación de trabajo, se presumen ciertas las condiciones que alega el trabajador, salvo prueba en contrario."),
  n("CT", "420", "Salarios caídos",
    "Cuando hay despido de hecho sin causa justificada, el patrono paga además los salarios que el trabajador dejó de percibir desde la demanda hasta la sentencia de primera instancia, con un máximo de treinta y cinco días."),
  n("CT", "461", "Valoración de la prueba",
    "Salvo disposición en contrario, la prueba se valora conforme a las reglas de la sana crítica."),
  n("CT", "602", "Aplicación supletoria del proceso civil",
    "En los juicios de trabajo, lo que el Código no prevé se rige supletoriamente por la legislación procesal civil, hoy el Código Procesal Civil y Mercantil."),

  // ---------------- Penal (Código Penal) ----------------
  n("CP", "207", "Hurto",
    "Comete hurto quien, con ánimo de lucro propio o ajeno, se apodera de una cosa mueble total o parcialmente ajena, sacándola de la esfera de custodia de quien la tiene. Es delito si la cosa vale más de doscientos colones (unos US$ 22,86); si vale menos, es falta (art. 379)."),
  n("CP", "208", "Hurto agravado",
    "El hurto se agrava cuando concurre alguna de las circunstancias que enumera el artículo; entre ellas, arrebatar la cosa del cuerpo de la víctima (núm. 5), actuar dos o más personas (núm. 6) o cometerlo en paradas, estaciones o vehículos de transporte de pasajeros o en lugares abiertos al público (núm. 11). Pena de diez a quince años de prisión según la reforma del D.L. 210/2025."),
  n("CP", "212", "Robo",
    "Comete robo quien, con ánimo de lucro, se apodera de una cosa mueble ajena empleando violencia en la persona. La violencia puede ser anterior al hecho para facilitarlo, simultánea, o inmediatamente posterior para consumarlo o asegurar la impunidad. Pena de diez a veinte años de prisión."),
  n("CP", "142", "Lesiones",
    "Comete lesiones quien causa a otro un daño en su salud que menoscaba su integridad personal y le produce incapacidad para sus ocupaciones ordinarias o enfermedad de cinco a veinte días, siempre que haya sido necesaria asistencia médica o quirúrgica. Pena de uno a tres años de prisión."),
  n("CP", "143", "Lesiones graves",
    "Si la incapacidad para las ocupaciones ordinarias o la enfermedad supera los veinte días, con asistencia médica o quirúrgica, las lesiones son graves. Pena de tres a seis años de prisión."),
  n("CP", "144", "Lesiones muy graves",
    "Son muy graves las lesiones que producen grave deformidad física, grave perturbación funcional permanente, pérdida de un órgano o miembro principal, grave perturbación psíquica o una enfermedad que ponga en grave peligro la salud. Pena de cuatro a ocho años de prisión."),
  n("CP", "27 num. 2", "Legítima defensa",
    "No es responsable penalmente quien actúa en defensa de su persona o de sus derechos, o de los de otro, si concurren tres requisitos: a) agresión ilegítima; b) necesidad razonable de la defensa empleada para impedirla o repelerla; y c) falta de provocación suficiente de parte de quien se defiende."),
  n("CP", "28", "Error",
    "El error invencible sobre el hecho constitutivo del delito excluye la responsabilidad; si es vencible, el hecho se castiga como culposo cuando la ley lo prevé. El error invencible sobre la ilicitud del hecho o sobre una causa de exclusión de la responsabilidad, como creer que existía una agresión, exime de pena; si es vencible, la atenúa (art. 69)."),
  n("CP", "29 num. 2", "Exceso en la legítima defensa",
    "Es circunstancia atenuante excederse en los límites de la legítima defensa, del estado de necesidad o del cumplimiento de un deber, siempre que el exceso no provenga de una excitación o perturbación que lo haga excusable."),

  // ---------------- Procesal penal (Código Procesal Penal) ----------------
  n("CPP", "6", "Presunción de inocencia",
    "Toda persona a quien se impute un delito se presume inocente y es tratada como tal hasta que se pruebe su culpabilidad en un juicio oral y público, con todas las garantías del debido proceso. La carga de la prueba corresponde a los acusadores."),
  n("CPP", "7", "In dubio pro reo",
    "En caso de duda, el juez considera lo más favorable al imputado."),
  n("CPP", "52", "Competencia del tribunal del jurado",
    "El tribunal del jurado conoce de los delitos de lesiones (simples, graves, muy graves y agravadas), de los delitos contra la autonomía personal y de los daños. Si hay conexión con un delito que corresponde al tribunal de sentencia, conoce este."),
  n("CPP", "179", "Valoración de la prueba",
    "Los jueces valoran en conjunto, según las reglas de la sana crítica, la prueba lícita, pertinente y útil que fue admitida y producida en el proceso."),
  n("CPP", "209", "Interrogatorio de testigos",
    "El testigo presta juramento o promesa de decir verdad. Interroga primero la parte que lo presentó (interrogatorio directo) y luego la contraria (contrainterrogatorio); se admiten nuevas rondas limitadas a temas nuevos. El juez impide las preguntas capciosas e impertinentes y las presiones indebidas. En el interrogatorio directo las preguntas sugestivas están prohibidas, salvo con un testigo hostil, con la parte contraria o un testigo identificado con ella, o con quien tiene dificultad para expresarse."),
  n("CPP", "210", "Objeciones",
    "Las objeciones a las preguntas de la parte contraria deben ser oportunas y específicas; si no se objeta a tiempo, se pierde el derecho. También son objetables la conducta del interrogador y las respuestas que no sean directas, concretas, pertinentes y sobre hechos que el testigo conoce personalmente."),
  n("CPP", "211", "Resolución de las objeciones",
    "El juez resuelve la objeción en el acto, admitiéndola o rechazándola. Si la admite, indica que se reformule la pregunta. Contra lo resuelto procede revocatoria."),
  n("CPP", "253", "Reconocimiento de personas",
    "El juez puede ordenar el reconocimiento de una persona para identificarla o para establecer que quien la menciona efectivamente la conoce o la vio."),
  n("CPP", "254", "Interrogatorio previo al reconocimiento",
    "Antes del reconocimiento, se pregunta a quien va a reconocer si conoce a la persona y si la vio antes o después del hecho, personalmente o en imagen."),
  n("CPP", "255", "Forma del reconocimiento en rueda",
    "La persona se muestra junto con al menos otras tres de apariencia semejante. Quien reconoce, desde un lugar en el que no puede ser visto, dice con claridad si entre ellas está la persona a la que se refirió. Se levanta acta de lo ocurrido."),
  n("CPP", "391", "Alegatos finales y última palabra",
    "Terminada la recepción de prueba, alegan por su orden el fiscal, el querellante y el defensor. Pueden replicar solo para refutar argumentos no discutidos, y la última intervención corresponde siempre a la defensa. Si la víctima está presente, se le concede la palabra; por último, el juez pregunta al imputado si tiene algo más que manifestar y cierra el debate."),
  n("CPP", "396", "Pronunciamiento del fallo",
    "La sentencia se pronuncia en nombre de la República de El Salvador. Al regresar a la sala, el juez expone oralmente los fundamentos y lee la parte dispositiva; la sentencia escrita se entrega después, dentro del plazo legal."),
  n("CPP", "412", "Veredicto del jurado",
    "Los jurados votan oralmente si el acusado es culpable o inocente, sin abstenciones: la abstención se cuenta como voto absolutorio. Para un veredicto de culpabilidad se necesitan al menos tres de los cinco votos. El jurado decide por íntima convicción, sin expresar sus razones."),

  // ---------------- Civil (Código Civil) ----------------
  n("CC", "1427", "Daño emergente y lucro cesante",
    "La indemnización de perjuicios comprende el daño emergente y el lucro cesante, salvo que la ley la limite expresamente al daño emergente."),
  n("CC", "1569", "Carga de la prueba",
    "Incumbe probar las obligaciones o su extinción a quien alega aquellas o esta."),
  n("CC", "2065", "Obligación de indemnizar",
    "El que ha cometido un delito, cuasidelito o falta que ha inferido daño a otro está obligado a la indemnización, sin perjuicio de la pena que corresponda."),
  n("CC", "2073", "Responsabilidad por los dependientes",
    "Los amos responden por la conducta de sus dependientes en el ejercicio de sus funciones, aunque el hecho no se haya ejecutado a su vista. Se liberan si prueban que el dependiente actuó de un modo impropio que no tenían medio de prever o impedir empleando el cuidado ordinario."),
  n("CC", "2080", "Regla general de la responsabilidad",
    "Por regla general, todo daño que pueda imputarse a malicia o negligencia de otra persona debe ser reparado por esta."),
  n("CC", "2081", "Imprudencia de la víctima",
    "La apreciación del daño está sujeta a reducción si quien lo sufrió se expuso a él imprudentemente."),

  // ---------------- Daño moral (D.L. 216/2015) ----------------
  n("LRDM", "2", "Concepto de daño moral",
    "Daño moral es todo agravio que, derivado de una acción u omisión ilícita, afecta un derecho extrapatrimonial. Procede tanto en la responsabilidad extracontractual como en la contractual, pero el mero incumplimiento de un contrato no lo constituye."),
  n("LRDM", "3", "Causas de reparación",
    "Dan lugar a reparación, entre otras causas, las acciones u omisiones ilícitas, intencionales o culposas, en el ámbito civil, mercantil, administrativo o penal, que afecten derechos humanos o de la personalidad, y la afectación sustancial del proyecto de vida (lit. d)."),
  n("LRDM", "9", "Vía procesal",
    "La pretensión de reparación por daño moral se tramita por el proceso declarativo común del Código Procesal Civil y Mercantil, cualquiera sea su cuantía."),
  n("LRDM", "11", "Carga de la prueba del daño moral",
    "La carga de la prueba del daño moral corresponde a quien reclama su reparación."),
  n("LRDM", "15", "Determinación del monto",
    "El monto de la indemnización se fija con equidad y razonabilidad, atendiendo a las condiciones personales del afectado y del responsable, a las circunstancias del caso y, en especial, a la gravedad del hecho y a la culpa."),

  // ---------------- Consumidor (D.L. 776/2005) ----------------
  n("LPC", "3", "Consumidor",
    "Es consumidor quien adquiere, utiliza o disfruta bienes o servicios, y también quien recibe una oferta de ellos (lit. a), aunque todavía no haya comprado."),
  n("LPC", "4", "Derechos básicos del consumidor",
    "Entre los derechos básicos del consumidor están recibir información completa y veraz, incluidos los riesgos (lit. c), y ser protegido contra los riesgos de productos o servicios que, en condiciones normales o previsibles, pongan en peligro su vida, su salud o su integridad (lit. h)."),
  n("LPC", "6", "Seguridad e información de riesgos",
    "Los productos y servicios no deben implicar riesgos para la vida, la salud o la seguridad de los consumidores, salvo los legalmente admitidos. Los riesgos de un uso previsible deben informarse previamente por medios apropiados."),
  n("LPC", "7", "Obligaciones de seguridad del proveedor",
    "Los proveedores deben cumplir las condiciones que garanticen la seguridad, la calidad y la salubridad de las instalaciones, locales y espacios de uso público (lit. g)."),
  n("LPC", "35", "Responsabilidad solidaria de los proveedores",
    "Las acciones u omisiones de quienes producen, comercializan o facilitan productos o servicios y causan daños hacen solidariamente responsables a esos proveedores, salvo que acrediten haber cumplido las exigencias legales y reglamentarias."),
  n("LPC", "150", "Responsabilidad civil independiente",
    "Las sanciones administrativas de esta ley no excluyen la responsabilidad civil, penal o de otro orden que corresponda."),

  // ---------------- Tránsito ----------------
  n("LTTTSV", "63", "Prioridad de paso en intersecciones",
    "En las intersecciones se atiende a la señalización. A falta de señal, el conductor debe ceder el paso a los vehículos que se aproximen primero."),
  n("LTTTSV", "67", "Velocidad y deber de precaución",
    "Todo conductor debe respetar los límites de velocidad y tener en cuenta su estado físico y psíquico, las condiciones de la vía, del vehículo y de la carga, y las condiciones meteorológicas y de circulación."),
  n("LPEAT", "17", "Presunciones de culpabilidad",
    "Se presume la culpabilidad del conductor que maneja con infracción grave de las normas de tránsito, entre ellas las de velocidad y las señales de cruce o alto (lit. b). Por el art. 54, esas presunciones se extienden, en lo pertinente, a las colisiones entre vehículos."),
  n("LPEAT", "36", "Responsables solidarios",
    "Responden solidariamente por los daños a terceros el conductor del vehículo causante, los fiadores y aseguradores hasta el límite del contrato, los terceros culpables y quien tenga el vehículo en propiedad o por cualquier otro título si lo usa una empresa industrial, comercial o de servicios (lit. d). No hay solidaridad si el reclamante es el único culpable o si hubo fuerza mayor o caso fortuito."),

  // ---------------- Procesal civil (Código Procesal Civil y Mercantil) ----------------
  n("CPCM", "20", "Aplicación supletoria",
    "En defecto de disposición específica en las leyes que regulan procesos distintos del civil y mercantil, las normas del Código Procesal Civil y Mercantil se aplican supletoriamente."),
  n("CPCM", "321", "Carga de la prueba",
    "La carga de la prueba es exclusiva de las partes. El juez solo puede ordenar diligencias para aclarar puntos oscuros de la prueba ya aportada, sin introducir hechos ni medios nuevos."),
  n("CPCM", "336", "Deber de exhibir documentos",
    "Las partes deben exhibir los documentos que estén en su poder y de los que dependa algún elemento del proceso. El juez puede ordenarlo bajo multa."),
  n("CPCM", "348", "Forma de las preguntas",
    "Las preguntas se formulan oralmente, de manera clara y precisa, sin valoraciones, sugestiones, calificaciones ni comentarios que dirijan la respuesta. Cuando se interroga a la parte contraria rigen las reglas del contrainterrogatorio."),
  n("CPCM", "356", "Credibilidad del testigo",
    "La credibilidad de un testigo puede impugnarse por su comportamiento, su capacidad de percepción, sus prejuicios o intereses y sus declaraciones anteriores. No se admite prueba sobre creencias religiosas o convicciones políticas."),
  n("CPCM", "366", "Interrogatorio directo",
    "Pregunta primero la parte que propuso al testigo. El testigo responde sobre lo que conoce personalmente, sin leer notas salvo autorización del juez, y no puede emitir opiniones ni hacer especulaciones."),
  n("CPCM", "367", "Contrainterrogatorio",
    "Concluido el directo, la parte contraria puede contrainterrogar, y en el contrainterrogatorio se permiten las preguntas sugestivas. Pueden usarse documentos, actas de declaraciones anteriores o deposiciones del testigo para demostrar contradicciones o pedir aclaraciones. El nuevo directo y el nuevo contrainterrogatorio se limitan a materias nuevas."),
  n("CPCM", "401", "Soportes destruidos",
    "Los medios de reproducción de imagen o los soportes de datos destruidos total o parcialmente no hacen fe, salvo que su contenido siga siendo inteligible."),
  n("CPCM", "407", "Régimen de las objeciones",
    "Las objeciones deben ser oportunas, específicas y fundadas; si no se objeta a tiempo, se entiende renunciado el derecho. El juez admite o rechaza la objeción con fundamento, y contra esa decisión procede revocatoria."),
  n("CPCM", "408", "Preguntas objetables",
    "Pueden objetarse, entre otras, las preguntas impertinentes, sugestivas, repetitivas, capciosas, compuestas, especulativas o ambiguas, y las que asumen hechos no probados."),
  n("CPCM", "412", "Contenido de los alegatos finales",
    "En los alegatos finales cada parte relata los hechos que considera probados, con la prueba de cada uno, argumenta sobre la falta de prueba de la contraria y sobre el derecho aplicable, sin cambiar la pretensión. Si pide una condena en dinero, debe fijar montos líquidos."),
  n("CPCM", "415", "Presunciones judiciales",
    "El juez puede presumir la existencia de un hecho a partir de indicios precisos, graves, numerosos y concordantes, siempre que entre ellos y el hecho presumido haya un enlace razonado."),
  n("CPCM", "416", "Valoración de la prueba",
    "La prueba se valora en conjunto según las reglas de la sana crítica, salvo la documental, que tiene valor tasado. Cada medio recibe su valor propio y los que versan sobre un mismo hecho se valoran en común, con motivación especial."),
  n("CPCM", "417", "Fallo y sentencia",
    "Al terminar los alegatos, el juez dicta en voz el fallo con una motivación sucinta, bajo pena de nulidad; por la complejidad del caso puede diferirlo hasta tres días hábiles. La sentencia escrita se dicta dentro de los quince días siguientes."),
];

export const NORMAS_POR_ID: Record<string, Norma> = Object.fromEntries(
  NORMAS.map((x) => [x.id, x]),
);

const SIGLA: Partial<Record<CuerpoNormativo, string>> = {
  CN: "Cn.",
  CT: "CT",
  CC: "CC",
  CPCM: "CPCM",
  LPC: "LPC",
  LTTTSV: "LTTTSV",
  LPEAT: "LPEAT",
  LRDM: "LRDM",
  CP: "CP",
  CPP: "CPP",
  CADH: "CADH",
};

/** Sigla con que se cita el cuerpo: "Cn.", "CT", "CPCM"… */
export function siglaCuerpo(cuerpo: CuerpoNormativo): string {
  return SIGLA[cuerpo] ?? cuerpo;
}

export function etiquetaNorma(norma: Norma): string {
  return `Art. ${norma.articulo} ${siglaCuerpo(norma.cuerpo)}`;
}

export function normaIdDe(cuerpo: CuerpoNormativo, articulo: string): string {
  return `${cuerpo}-${articulo.replace(/\s+/g, "").replace(/\./g, "")}`;
}
