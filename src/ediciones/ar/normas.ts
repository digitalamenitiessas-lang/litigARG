// Contenido de LitigARG (Argentina). La otra edición tiene su propio archivo en src/ediciones/sv/normas.ts.
import type { CuerpoNormativo, Norma } from "../../lib/types";

/**
 * Base normativa verificable. Cada entrada es una síntesis pedagógica fiel del
 * artículo, no una transcripción literal: la interfaz lo aclara y remite al
 * texto oficial (InfoLEG / SAIJ; el CPP de Tucumán, en el sitio del Poder Judicial de
 * Tucumán). El CPPF se sintetizó del texto ordenado 2019 (Decreto 118/2019) y del texto
 * actualizado de la Ley 27.063 en InfoLEG (diciembre de 2026). Ampliarla es agregar entradas acá.
 */
export const CUERPOS: Record<string, { nombre: string; ley: string }> = {
  LCT: { nombre: "Ley de Contrato de Trabajo", ley: "Ley 20.744" },
  CCyCN: { nombre: "Código Civil y Comercial de la Nación", ley: "Ley 26.994" },
  LT: { nombre: "Ley Nacional de Tránsito", ley: "Ley 24.449" },
  LDC: { nombre: "Ley de Defensa del Consumidor", ley: "Ley 24.240" },
  CP: { nombre: "Código Penal de la Nación", ley: "Ley 11.179" },
  CN: { nombre: "Constitución Nacional", ley: "CN" },
  CPCCN: { nombre: "Código Procesal Civil y Comercial de la Nación", ley: "Ley 17.454" },
  CPPN: { nombre: "Código Procesal Penal de la Nación", ley: "Ley 23.984" },
  CPPTuc: { nombre: "Código Procesal Penal de Tucumán", ley: "Ley 8.933" },
  CPPF: { nombre: "Código Procesal Penal Federal", ley: "Ley 27.063 (t.o. 2019)" },
  LE: { nombre: "Ley de Estupefacientes", ley: "Ley 23.737" },
  CADH: { nombre: "Convención Americana sobre Derechos Humanos", ley: "art. 75 inc. 22 CN" },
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
  // ---------------- Laboral (LCT) ----------------
  n("LCT", "9", "Principio de la norma más favorable",
    "Ante duda sobre la aplicación o interpretación de normas legales o convencionales prevalece la más favorable al trabajador. Si la duda recae en la interpretación de la ley o en la apreciación de la prueba en los casos concretos, los jueces deciden en el sentido más favorable al trabajador."),
  n("LCT", "21", "Contrato de trabajo",
    "Hay contrato de trabajo cuando una persona humana se obliga a realizar actos, ejecutar obras o prestar servicios en favor de otra y bajo su dependencia, durante un período determinado o indeterminado, mediante el pago de una remuneración."),
  n("LCT", "23", "Presunción de la existencia del contrato de trabajo",
    "La prestación de servicios hace presumir la existencia de un contrato de trabajo, salvo que las circunstancias demuestren lo contrario. Desde la reforma de la Ley 27.742 (2024), la presunción no rige para contrataciones de obras, servicios profesionales u oficios con facturación o pago por los medios bancarios que fije la reglamentación."),
  n("LCT", "52", "Libro especial",
    "El empleador debe llevar un libro especial, registrado y rubricado, donde consten los datos del trabajador, la fecha de ingreso, la remuneración y demás datos que permitan una exacta evaluación de las obligaciones a su cargo."),
  n("LCT", "55", "Omisión de exhibir libros y registros",
    "La falta de exhibición, a requerimiento judicial o administrativo, del libro, registros, planillas u otros elementos de contralor se tiene como presunción a favor de las afirmaciones del trabajador sobre las circunstancias que debían constar en ellos."),
  n("LCT", "57", "Intimaciones. Presunción",
    "El silencio del empleador ante la intimación fehaciente del trabajador sobre el cumplimiento o incumplimiento de obligaciones del contrato constituye presunción en su contra. El plazo para responder no puede ser inferior a dos días hábiles."),
  n("LCT", "63", "Principio de la buena fe",
    "Las partes deben obrar de buena fe, ajustando su conducta a lo propio de un buen empleador y de un buen trabajador, tanto al celebrar, ejecutar o extinguir el contrato o la relación de trabajo."),
  n("LCT", "231", "Plazos de preaviso",
    "El contrato no puede disolverse sin preaviso: quince días durante el período de prueba, un mes si la antigüedad no excede de cinco años y dos meses si es superior."),
  n("LCT", "232", "Indemnización sustitutiva del preaviso",
    "La parte que omita el preaviso o lo otorgue de modo insuficiente debe abonar una indemnización equivalente a la remuneración que correspondería durante los plazos del art. 231."),
  n("LCT", "233", "Integración del mes de despido",
    "Si la extinción se produce sin preaviso y en fecha que no coincide con el último día del mes, la indemnización sustitutiva se integra con una suma igual a los salarios de los días faltantes hasta fin de mes."),
  n("LCT", "242", "Justa causa",
    "Cualquiera de las partes puede denunciar el contrato ante la inobservancia por la otra de obligaciones que configuren injuria y que, por su gravedad, no consienta la prosecución de la relación. La valoración corresponde prudencialmente a los jueces, considerando las modalidades y circunstancias personales de cada caso."),
  n("LCT", "243", "Comunicación e invariabilidad de la causa",
    "El despido por justa causa y la denuncia del contrato por el trabajador deben comunicarse por escrito, con expresión suficientemente clara de los motivos. Ante la demanda, no se admite la modificación de la causa invocada."),
  n("LCT", "245", "Indemnización por antigüedad o despido",
    "En el despido sin justa causa, el empleador abona un mes de sueldo por cada año de servicio o fracción mayor de tres meses, sobre la mejor remuneración mensual, normal y habitual del último año o del tiempo de prestación si fuera menor, con los topes y pisos que fija la norma."),
  n("LCT", "246", "Despido indirecto",
    "Cuando el trabajador denuncia el contrato fundado en justa causa, tiene derecho a las indemnizaciones de los arts. 232, 233 y 245."),

  // ---------------- Civil: responsabilidad (CCyCN) ----------------
  n("CCyCN", "1716", "Deber de reparar",
    "La violación del deber de no dañar a otro, o el incumplimiento de una obligación, da lugar a la reparación del daño causado."),
  n("CCyCN", "1717", "Antijuridicidad",
    "Cualquier acción u omisión que causa un daño a otro es antijurídica si no está justificada."),
  n("CCyCN", "1721", "Factores de atribución",
    "La atribución de un daño puede basarse en factores objetivos o subjetivos. En ausencia de normativa, el factor de atribución es la culpa."),
  n("CCyCN", "1722", "Factor objetivo",
    "El factor es objetivo cuando la culpa del agente es irrelevante para atribuir responsabilidad. El responsable se libera demostrando la causa ajena, salvo disposición legal en contrario."),
  n("CCyCN", "1724", "Factores subjetivos",
    "Son factores subjetivos la culpa y el dolo. La culpa consiste en la omisión de la diligencia debida según la naturaleza de la obligación y las circunstancias de las personas, el tiempo y el lugar; comprende la imprudencia, la negligencia y la impericia."),
  n("CCyCN", "1726", "Relación causal",
    "Son reparables las consecuencias dañosas que tienen nexo adecuado de causalidad con el hecho productor del daño. Salvo disposición en contrario, se indemnizan las consecuencias inmediatas y las mediatas previsibles."),
  n("CCyCN", "1729", "Hecho del damnificado",
    "La responsabilidad puede ser excluida o limitada por la incidencia del hecho del damnificado en la producción del daño, salvo que la ley o el contrato exijan su culpa, su dolo u otra circunstancia especial."),
  n("CCyCN", "1734", "Prueba de factores de atribución y eximentes",
    "Excepto disposición legal, la carga de la prueba de los factores de atribución y de las circunstancias eximentes corresponde a quien los alega."),
  n("CCyCN", "1735", "Facultades judiciales sobre la carga de la prueba",
    "El juez puede distribuir la carga de la prueba de la culpa o de haber actuado con la diligencia debida, ponderando cuál de las partes está en mejor situación para aportarla, comunicándolo a las partes para que ofrezcan prueba."),
  n("CCyCN", "1737", "Concepto de daño",
    "Hay daño cuando se lesiona un derecho o un interés no reprobado por el ordenamiento jurídico, que tenga por objeto la persona, el patrimonio o un derecho de incidencia colectiva."),
  n("CCyCN", "1738", "Indemnización",
    "La indemnización comprende la pérdida o disminución del patrimonio de la víctima, el lucro cesante y la pérdida de chances, e incluye las consecuencias de la violación de los derechos personalísimos, la integridad personal, la salud psicofísica y las afecciones espirituales legítimas."),
  n("CCyCN", "1741", "Consecuencias no patrimoniales",
    "Está legitimado para reclamar la indemnización de las consecuencias no patrimoniales el damnificado directo. El monto debe fijarse ponderando las satisfacciones sustitutivas y compensatorias que pueden procurar las sumas reconocidas."),
  n("CCyCN", "1744", "Prueba del daño",
    "El daño debe ser acreditado por quien lo invoca, excepto que la ley lo impute o presuma, o que surja notorio de los propios hechos."),
  n("CCyCN", "1746", "Incapacidad física o psíquica",
    "En caso de lesiones o incapacidad permanente, física o psíquica, la indemnización se evalúa mediante un capital que, con sus rentas, cubra la disminución de la aptitud del damnificado para realizar actividades productivas o económicamente valorables."),
  n("CCyCN", "1757", "Hecho de las cosas y actividades riesgosas",
    "Toda persona responde por el daño causado por el riesgo o vicio de las cosas, o de las actividades riesgosas o peligrosas por su naturaleza, los medios empleados o las circunstancias de su realización. La responsabilidad es objetiva; no eximen la autorización administrativa ni el cumplimiento de técnicas de prevención."),
  n("CCyCN", "1758", "Sujetos responsables",
    "El dueño y el guardián son responsables concurrentes del daño causado por las cosas. Guardián es quien ejerce, por sí o por terceros, el uso, la dirección y el control de la cosa, o quien obtiene un provecho de ella."),
  n("CCyCN", "1769", "Accidentes de tránsito",
    "Los artículos referidos a la responsabilidad derivada de la intervención de cosas se aplican a los daños causados por la circulación de vehículos."),
  n("CCyCN", "1094", "Interpretación en relaciones de consumo",
    "Las normas que regulan las relaciones de consumo se aplican e interpretan conforme el principio de protección del consumidor y el de acceso al consumo sustentable. Ante duda, prevalece la interpretación más favorable al consumidor."),

  // ---------------- Tránsito (Ley 24.449) ----------------
  n("LT", "39", "Condiciones para conducir",
    "Los conductores deben, en la vía pública, circular con cuidado y prevención, conservando en todo momento el dominio efectivo del vehículo y teniendo en cuenta los riesgos propios de la circulación."),
  n("LT", "41", "Prioridad de paso",
    "Todo conductor debe ceder siempre el paso en las encrucijadas al que cruza desde su derecha. Esa prioridad es absoluta y solo se pierde en los supuestos que la norma enumera (señalización en contrario, vehículos ferroviarios o de emergencia, semiautopistas, peatones que cruzan lícitamente, entre otros)."),
  n("LT", "50", "Velocidad precautoria",
    "El conductor debe circular siempre a una velocidad que, según su salud, el estado del vehículo, la visibilidad, la calzada, el clima y la densidad del tránsito, le permita tener el total dominio del vehículo."),
  n("LT", "51", "Velocidades máximas",
    "Fija los límites de velocidad. En zona urbana: 40 km/h en calles y 60 km/h en avenidas, salvo señalización distinta."),

  // ---------------- Consumo (Ley 24.240 y CN) ----------------
  n("LDC", "3", "Interpretación más favorable al consumidor",
    "Las disposiciones de la ley se integran con las normas generales y especiales aplicables a las relaciones de consumo; en caso de duda sobre su interpretación prevalece la más favorable al consumidor."),
  n("LDC", "5", "Protección al consumidor (seguridad)",
    "Las cosas y servicios deben suministrarse de forma tal que, utilizados en condiciones previsibles o normales de uso, no presenten peligro alguno para la salud o integridad física de los consumidores o usuarios."),
  n("LDC", "40", "Responsabilidad por vicio o riesgo",
    "Si el daño al consumidor resulta del vicio o riesgo de la cosa o de la prestación del servicio, responden solidariamente el productor, fabricante, importador, distribuidor, proveedor y vendedor. Solo se libera quien demuestre que la causa del daño le ha sido ajena."),
  n("LDC", "52 bis", "Daño punitivo",
    "Al proveedor que no cumpla sus obligaciones legales o contractuales con el consumidor, el juez puede aplicar, a instancia del damnificado, una multa civil a su favor, graduada según la gravedad del hecho y demás circunstancias del caso."),
  n("LDC", "53", "Deber de aportar prueba",
    "Los proveedores deben aportar al proceso todos los elementos de prueba que obren en su poder, conforme a las características del bien o servicio, y colaborar en el esclarecimiento de la cuestión debatida."),
  n("CN", "42", "Derechos de consumidores y usuarios",
    "Los consumidores y usuarios tienen derecho, en la relación de consumo, a la protección de su salud, seguridad e intereses económicos, a una información adecuada y veraz, a la libertad de elección y a condiciones de trato equitativo y digno."),

  // ---------------- Penal ----------------
  n("CP", "34 inc. 6", "Legítima defensa propia",
    "No es punible quien obra en defensa propia o de sus derechos si concurren: a) agresión ilegítima; b) necesidad racional del medio empleado para impedirla o repelerla; c) falta de provocación suficiente por parte de quien se defiende."),
  n("CP", "35", "Exceso",
    "Quien excede los límites impuestos por la ley, la autoridad o la necesidad es castigado con la pena fijada para el delito por culpa o imprudencia."),
  n("CP", "89", "Lesiones leves",
    "Se reprime con prisión de un mes a un año a quien causa a otro, en el cuerpo o en la salud, un daño no previsto en otra disposición del código."),
  n("CP", "90", "Lesiones graves",
    "Se reprime con reclusión o prisión de uno a seis años si la lesión produce debilitación permanente de la salud, de un sentido, órgano o miembro, dificultad permanente de la palabra, pone en peligro la vida, inutiliza para el trabajo por más de un mes o causa una deformación permanente del rostro."),
  n("CP", "162", "Hurto",
    "Se reprime con prisión de un mes a dos años a quien se apodera ilegítimamente de una cosa mueble, total o parcialmente ajena."),
  n("CP", "164", "Robo",
    "Se reprime con prisión de un mes a seis años a quien se apodera ilegítimamente de una cosa mueble, total o parcialmente ajena, con fuerza en las cosas o con violencia física en las personas, sea antes del robo para facilitarlo, en el acto de cometerlo o después para procurar su impunidad."),
  n("CN", "18", "Garantías del proceso penal",
    "Nadie puede ser penado sin juicio previo fundado en ley anterior al hecho del proceso, ni obligado a declarar contra sí mismo. Es inviolable la defensa en juicio de la persona y de los derechos."),
  n("CADH", "8.2", "Presunción de inocencia",
    "Toda persona inculpada de delito tiene derecho a que se presuma su inocencia mientras no se establezca legalmente su culpabilidad."),
  n("CPPN", "3", "In dubio pro reo",
    "En caso de duda debe estarse a lo que sea más favorable al imputado."),

  // ---------------- Procesal penal de Tucumán (Ley 8.933, t.o. con la Ley 10.011) ----------------
  n("CPPTuc", "273", "Dirección del debate",
    "Quien preside dirige la audiencia y modera los interrogatorios, impidiendo las intervenciones impertinentes sin coartar la acusación ni la amplitud de la defensa. Sus decisiones solo admiten reposición, que equivale a reservar el recurso contra la sentencia."),
  n("CPPTuc", "285", "Interrogatorio de testigos y peritos",
    "El testigo relata lo que sabe del hecho y luego lo interrogan y contrainterrogan las partes; los jueces no preguntan. En el examen directo no se admiten preguntas sugestivas, salvo con el testigo hostil, y nunca preguntas engañosas, repetitivas, ambiguas o que coaccionen al testigo. Se lo puede confrontar con sus declaraciones previas. Las partes objetan indicando el motivo y el tribunal resuelve en el acto o después de oír a la contraparte."),

  // ---------------- Procesal penal federal (Ley 27.063, t.o. 2019: sistema acusatorio) ----------------
  n("CPPF", "2", "Principios del proceso acusatorio",
    "Durante todo el proceso rigen la igualdad entre las partes, la oralidad, la publicidad, la contradicción, la concentración, la inmediación, la simplicidad, la celeridad y la desformalización. Las audiencias son públicas, salvo las excepciones del código."),
  n("CPPF", "3", "Principio de inocencia",
    "Nadie puede ser considerado ni tratado como culpable hasta que una sentencia firme, dictada en base a pruebas legítimamente obtenidas, desvirtúe su estado de inocencia. El imputado no debe ser presentado como culpable."),
  n("CPPF", "9", "Separación de funciones",
    "Los fiscales no pueden realizar actos propiamente jurisdiccionales y los jueces no pueden realizar actos de investigación ni impulsar la persecución penal."),
  n("CPPF", "10", "Apreciación de la prueba",
    "Los jueces valoran la prueba según la sana crítica racional: lógica, conocimientos científicos y máximas de la experiencia. La prueba solo vale si se obtuvo e incorporó conforme a la Constitución, los tratados y el código."),
  n("CPPF", "11", "In dubio pro imputado",
    "En caso de duda, se está a lo más favorable para el imputado. La inobservancia de una garantía no puede hacerse valer en su perjuicio."),
  n("CPPF", "135", "Reglas sobre la prueba",
    "La fiscalía recolecta la prueba con objetividad y lealtad procesal; las demás partes pueden recolectar la suya y la defensa lleva su propio legajo. Los jueces no pueden incorporar prueba de oficio. Solo se admite la prueba pertinente, útil y no sobreabundante."),
  n("CPPF", "138", "Requisa sin orden judicial",
    "Solo procede sin orden del juez si concurren circunstancias previas que, razonable y objetivamente, permitan presumir que se ocultan cosas relacionadas con un delito; si no es posible esperar la orden por peligro cierto de perder la prueba, y si se practica en la vía pública o en un lugar de acceso público. Se labra un acta con los motivos y se comunica de inmediato a la fiscalía."),
  n("CPPF", "157", "Cadena de custodia",
    "Para asegurar los elementos de prueba se establece una cadena de custodia que resguarda su identidad, estado y conservación. Se identifica a todas las personas que tuvieron contacto con ellos, que responden por su intervención."),
  n("CPPF", "283", "Juicio en dos etapas",
    "En la primera etapa se determina la existencia del hecho, su calificación y la responsabilidad del acusado. Si hay veredicto de culpabilidad, en la segunda se determina la pena, su modalidad y lugar de cumplimiento."),
  n("CPPF", "288", "Oralidad",
    "Toda intervención en el debate es oral. Los jueces resuelven y fundan verbalmente, y no admiten argumentaciones ni peticiones por escrito durante la audiencia; las partes pueden usar notas para ayudar a su memoria."),
  n("CPPF", "289", "Excepciones a la oralidad",
    "Solo se incorporan por lectura o exhibición el anticipo jurisdiccional de prueba, la prueba documental o de informes y las certificaciones, y las declaraciones previas de quien no puede declarar en el juicio por un motivo difícil de superar. Toda otra lectura no tiene valor, salvo para mostrar un documento al testigo o perito y facilitar su memoria, con autorización de los jueces. Se valoran los dichos de la audiencia."),
  n("CPPF", "290", "Dirección del debate",
    "Quien preside dirige la audiencia, modera la discusión y los interrogatorios e impide las intervenciones impertinentes, sin coartar la acusación ni la amplitud de la defensa. Puede fijar tiempos máximos iguales para todas las partes."),
  n("CPPF", "294", "Apertura del juicio oral",
    "Abierto el juicio, la fiscalía y la querella explican la acusación, los hechos, la prueba que van a producir y la calificación legal; luego la defensa presenta su caso. No se puede leer la acusación ni la presentación de la defensa."),
  n("CPPF", "296", "Recepción de pruebas",
    "La prueba se recibe en el orden que acuerden las partes; si no hay acuerdo, primero la de la fiscalía, luego la de la querella y por último la de la defensa. Cada parte decide el orden en que presenta la suya."),
  n("CPPF", "297", "Interrogatorio",
    "Interroga primero la parte que ofreció al testigo o perito; no hay nuevo interrogatorio después del contraexamen, salvo por información novedosa. En el examen directo no se admiten preguntas sugestivas, salvo con el testigo hostil; en el contraexamen se puede confrontar al testigo con sus propios dichos o con otras versiones. Nunca se admiten preguntas engañosas, repetitivas, ambiguas o destinadas a coaccionar. Se objeta indicando el motivo y los jueces resuelven en el acto si el exceso es manifiesto, o después de oír a la contraparte. Los jueces no preguntan: solo piden aclaraciones."),
  n("CPPF", "299", "Peritos",
    "Los peritos presentan sus conclusiones oralmente; pueden consultar sus informes y usar elementos auxiliares para explicar las operaciones que realizaron."),
  n("CPPF", "300", "Otros medios de prueba",
    "Los documentos se leen y exhiben indicando su origen; los objetos secuestrados se exhiben para su reconocimiento por testigos, peritos o el imputado. Las partes alegan y el juez resuelve solo sobre la prueba producida en el debate."),
  n("CPPF", "302", "Discusión final",
    "Terminada la prueba alegan la fiscalía, la querella, el actor civil, la defensa y el civilmente demandado, en ese orden, sin leer memoriales. Todas las partes pueden replicar, pero la última palabra es de la defensa. Cada alegato termina con peticiones concretas. Por último, el imputado puede decir lo que quiera."),
  n("CPPF", "307", "Correlación entre acusación y sentencia",
    "La sentencia no puede dar por acreditados hechos distintos de los de la acusación ni cambiar la calificación, salvo en beneficio del imputado y si fue debatida. No puede imponer una pena más grave que la pedida, y debe absolver si los acusadores lo piden."),

  // ---------------- Estupefacientes ----------------
  n("LE", "5 inc. c", "Comercio, almacenamiento y transporte de estupefacientes",
    "Se reprime con prisión de cuatro a quince años y multa a quien, sin autorización o con destino ilegítimo, comercie con estupefacientes, los tenga con fines de comercialización, los distribuya, los dé en pago, los almacene o los transporte."),

  // ---------------- Procesal civil (supletorio) ----------------
  n("CPCCN", "377", "Carga de la prueba",
    "Incumbe la carga de la prueba a la parte que afirme la existencia de un hecho controvertido. Cada parte debe probar el presupuesto de hecho de la norma que invoca como fundamento de su pretensión, defensa o excepción."),
  n("CPCCN", "386", "Apreciación de la prueba",
    "Salvo disposición legal en contrario, los jueces forman su convicción respecto de la prueba de conformidad con las reglas de la sana crítica."),
  n("CPCCN", "443", "Forma de las preguntas",
    "Cada pregunta contiene un solo hecho y es clara y concreta. No se admiten las formuladas en términos afirmativos, las que sugieren la respuesta ni las ofensivas o vejatorias."),
  n("CPCCN", "456", "Idoneidad de los testigos",
    "Las partes pueden alegar y probar acerca de la idoneidad de los testigos. El juez aprecia, según las reglas de la sana crítica, las circunstancias y motivos que corroboran o disminuyen la fuerza de sus declaraciones."),
];

export const NORMAS_POR_ID: Record<string, Norma> = Object.fromEntries(
  NORMAS.map((x) => [x.id, x]),
);

const SIGLA: Partial<Record<CuerpoNormativo, string>> = {
  LCT: "LCT",
  CCyCN: "CCyCN",
  LT: "Ley 24.449",
  LDC: "Ley 24.240",
  CP: "CP",
  CN: "CN",
  CPCCN: "CPCCN",
  CPPN: "CPPN",
  CPPTuc: "CPP Tucumán",
  CPPF: "CPPF",
  LE: "Ley 23.737",
  CADH: "CADH",
};

/** Sigla con que se cita el cuerpo: "LCT", "CPCCN", "Ley 24.449"… */
export function siglaCuerpo(cuerpo: CuerpoNormativo): string {
  return SIGLA[cuerpo] ?? cuerpo;
}

export function etiquetaNorma(norma: Norma): string {
  return `Art. ${norma.articulo} ${siglaCuerpo(norma.cuerpo)}`;
}

export function normaIdDe(cuerpo: CuerpoNormativo, articulo: string): string {
  return `${cuerpo}-${articulo.replace(/\s+/g, "").replace(/\./g, "")}`;
}
