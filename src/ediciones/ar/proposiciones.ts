// Contenido de LitigARG (Argentina). La otra edición tiene su propio archivo en src/ediciones/sv/proposiciones.ts.
import type { FuenteProp, NormaProp, Parte, Proposicion, RiesgoProp } from "../../lib/types";

/**
 * Teoría del caso de cada parte en los casos curados, en proposiciones fácticas.
 * Cada proposición dice qué hay que probar, con qué (datos de la ficha de un testigo,
 * debilidades que admite el testigo contrario o documentos) y por qué importa.
 * Los índices apuntan a "sabe" y "debilidades" de cada testigo en lib/casos.ts.
 */

const t = (testigo: string, sabe: number, dato: string): FuenteProp => ({ testigo, sabe, dato });
const admite = (testigo: string, debilidad: number, dato: string): FuenteProp => ({ testigo, debilidad, dato });
const doc = (documento: string, dato: string): FuenteProp => ({ documento, dato });
const riesgo = (testigo: string, debilidad: number, dato: string): RiesgoProp => ({ testigo, debilidad, dato });
const n = (id: string, porque: string): NormaProp => ({ id, porque });

type Teorias = Record<Parte, Proposicion[]>;

export const PROPOSICIONES: Record<string, Teorias> = {
  "gomez-distribuidora": {
    A: [
      {
        id: "A1",
        texto: "Daniela trabajaba de 8:30 a 17:30, no de 8 a 12.",
        controvertido: 0,
        fuentes: [
          t("villalba", 1, "ya estaba abriendo la caja a las 8:30"),
          t("villalba", 2, "se quedaba hasta el cierre"),
          doc("D3", "Ledesma le escribía a las 17:45: «Dani cerrá caja»"),
          doc("D4", "la empresa no exhibió el registro de ingresos"),
          admite("ledesma", 1, "él mismo le pedía que cerrara la caja a las 17:45"),
        ],
        riesgos: [riesgo("villalba", 1, "se fue en junio de 2024: no vio el último año"), riesgo("villalba", 0, "tiene un juicio contra la empresa")],
        normas: [n("LCT-55", "si no exhibe el registro, se presume cierto lo que afirma la trabajadora"), n("LCT-9", "la duda en la prueba favorece a la trabajadora")],
      },
      {
        id: "A2",
        texto: "Cobraba la diferencia en efectivo, en sobres.",
        controvertido: 1,
        fuentes: [t("villalba", 3, "vio sobres a fin de mes, en el depósito"), t("villalba", 4, "se comentaba que una parte se pagaba «en mano»")],
        riesgos: [riesgo("villalba", 2, "vio los sobres a ocho metros, sin ver el contenido"), riesgo("villalba", 3, "lo de «en mano» lo sabe de oídas")],
        normas: [n("LCT-245", "la indemnización se calcula sobre el salario real")],
      },
      {
        id: "A3",
        texto: "Negarse a registrarla fue una injuria que impedía seguir la relación.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [doc("D2", "intimó 48 horas y la empresa negó todo")],
        riesgos: [],
        normas: [n("LCT-242", "injuria grave que no consiente seguir la relación"), n("LCT-246", "el despido indirecto da las mismas indemnizaciones")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "Gómez trabajaba media jornada, de 8 a 12.",
        controvertido: 0,
        fuentes: [
          doc("D1", "recibos de 4 horas, firmados sin reservas"),
          t("ledesma", 0, "según el cronograma, de 8 a 12"),
          t("ledesma", 1, "a la tarde se quedaba por voluntad propia"),
          admite("villalba", 1, "no vio el último año de la relación"),
        ],
        riesgos: [
          riesgo("ledesma", 1, "él mismo mandaba los mensajes de las 17:45"),
          riesgo("ledesma", 2, "no sabe quién cerraba la caja si ella se iba a las 12"),
          riesgo("ledesma", 0, "hoy depende de la empresa"),
        ],
        normas: [n("CPCCN-386", "el tribunal valora en conjunto los recibos y los testimonios")],
      },
      {
        id: "B2",
        texto: "No hubo pagos en efectivo fuera de registro.",
        controvertido: 1,
        fuentes: [
          doc("D1", "recibos firmados todos los meses, sin reservas"),
          admite("villalba", 2, "vio los sobres de lejos, sin ver qué había"),
          admite("villalba", 3, "lo de «en mano» lo sabe por comentarios"),
        ],
        riesgos: [riesgo("ledesma", 0, "hoy depende de la empresa")],
        normas: [n("CPCCN-386", "un testimonio de oídas pesa poco con sana crítica")],
      },
      {
        id: "B3",
        texto: "El autodespido fue desproporcionado: había vías menos drásticas.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [t("ledesma", 2, "los recibos se firmaban sin quejas")],
        riesgos: [],
        normas: [n("LCT-242", "la injuria debe ser grave y se valora con prudencia")],
      },
    ],
  },

  "soria-farmacias": {
    A: [
      {
        id: "A1",
        texto: "El faltante no puede atribuirse a Soria: la caja y la clave eran compartidas.",
        controvertido: 0,
        fuentes: [
          t("rios", 0, "usaban la misma clave, «caja1»"),
          t("rios", 1, "el gerente sacaba efectivo sin dejar vale"),
          doc("D4", "«caja1» operó desde dos terminales ese turno"),
          admite("paz", 0, "él mismo retiraba efectivo de esa caja"),
        ],
        riesgos: [riesgo("rios", 0, "es amiga del actor"), riesgo("rios", 2, "no estuvo en el cierre del 14 de agosto")],
        normas: [n("CPCCN-377", "la empleadora debe probar la causa que invocó")],
      },
      {
        id: "A2",
        texto: "La carta de despido no dice qué hizo, ni cuándo, ni cuánto.",
        controvertido: 1,
        enAlegato: true,
        fuentes: [doc("D1", "«graves irregularidades», sin fecha ni monto")],
        riesgos: [],
        normas: [n("LCT-243", "la causa debe comunicarse con claridad y no puede cambiarse después")],
      },
      {
        id: "A3",
        texto: "Despedirlo sin antecedentes y sin descargo fue desproporcionado.",
        controvertido: 2,
        fuentes: [
          doc("D3", "seis años sin sanciones y dos felicitaciones"),
          t("rios", 3, "nunca tuvo problemas con la caja"),
          admite("paz", 1, "no se le pidió descargo"),
          admite("paz", 2, "no hubo denuncia ni sumario"),
        ],
        riesgos: [riesgo("rios", 0, "es amiga del actor")],
        normas: [n("LCT-242", "la sanción máxima exige una falta proporcionada")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "Soria cerró la caja el día del faltante.",
        controvertido: 0,
        fuentes: [
          t("paz", 1, "Matías cerró la caja ese día"),
          t("paz", 0, "el arqueo de las 21 dio el faltante"),
          doc("D2", "acta de arqueo: faltan $380.000"),
          admite("rios", 2, "ella no estuvo en el cierre"),
        ],
        riesgos: [riesgo("paz", 0, "él mismo retiraba efectivo"), riesgo("paz", 1, "el acta no tiene la firma del actor")],
        normas: [n("LCT-63", "el cajero custodia el dinero de buena fe")],
      },
      {
        id: "B2",
        texto: "La carta comunicó una causa concreta: irregularidades en la caja.",
        controvertido: 1,
        enAlegato: true,
        fuentes: [doc("D1", "invoca el manejo de caja y la pérdida de confianza")],
        riesgos: [],
        normas: [n("LCT-243", "basta que la causa sea identificable para el trabajador")],
      },
      {
        id: "B3",
        texto: "Un faltante de $380.000 destruye la confianza, aunque no haya antecedentes.",
        controvertido: 2,
        fuentes: [doc("D2", "faltante de $380.000 en su turno"), t("paz", 0, "detectó el faltante en el arqueo")],
        riesgos: [riesgo("paz", 2, "no hizo denuncia ni sumario")],
        normas: [n("LCT-242", "la pérdida de confianza puede ser injuria grave")],
      },
    ],
  },

  "medina-ramos": {
    A: [
      {
        id: "A1",
        texto: "Medina venía por la derecha y el auto no se detuvo antes de la esquina.",
        controvertido: 1,
        fuentes: [t("lucero", 2, "el auto no se detuvo antes de la esquina"), admite("framos", 2, "no vieron la moto antes de entrar a la esquina")],
        riesgos: [riesgo("lucero", 0, "miraba el celular hasta la frenada"), riesgo("lucero", 1, "conoce a la actora")],
        normas: [n("LT-41", "quien viene por la derecha tiene prioridad"), n("CCyCN-1769", "en los accidentes de tránsito responde el dueño del auto")],
      },
      {
        id: "A2",
        texto: "La moto era visible y el conductor no la vio a tiempo.",
        controvertido: 0,
        fuentes: [
          t("lucero", 3, "la moto tenía la luz encendida"),
          doc("D3", "las luces de la moto funcionaban"),
          admite("framos", 1, "iban eligiendo música en el estéreo"),
        ],
        riesgos: [riesgo("lucero", 2, "dijo que el auto venía rápido y la pericia la desmiente")],
        normas: [n("CCyCN-1757", "el auto es cosa riesgosa: el dueño debe probar una causa ajena")],
      },
      {
        id: "A3",
        texto: "Medina dejó de ganar unos $900.000 por mes durante su recuperación.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [doc("D4", "promedio de $900.000 mensuales"), doc("D2", "45 días de reposo laboral")],
        riesgos: [],
        normas: [n("CCyCN-1738", "la indemnización incluye el lucro cesante")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "La moto iba a 45-55 km/h en una calle de 40.",
        controvertido: 0,
        fuentes: [doc("D3", "pericia: entre 45 y 55 km/h"), t("framos", 1, "la moto apareció de golpe, muy rápido")],
        riesgos: [riesgo("framos", 0, "es hijo del demandado"), riesgo("framos", 1, "iba eligiendo música")],
        normas: [n("LT-51", "en calles, la velocidad máxima es de 40 km/h"), n("LT-50", "hay que conservar el dominio del vehículo")],
      },
      {
        id: "B2",
        texto: "El auto ya había ganado la encrucijada cuando llegó la moto.",
        controvertido: 1,
        fuentes: [
          doc("D1", "impacto en el lateral del auto, pasada la mitad de la calzada"),
          t("framos", 0, "venían a unos 20 km/h"),
          t("framos", 2, "su papá frenó apenas la vio"),
          admite("lucero", 0, "levantó la vista recién con la frenada"),
        ],
        riesgos: [riesgo("framos", 2, "admite que no la vieron antes de la esquina")],
        normas: [n("CCyCN-1729", "la conducta de la víctima limita o excluye la responsabilidad")],
      },
      {
        id: "B3",
        texto: "El lucro cesante no está probado más allá de los 45 días de reposo.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [doc("D2", "45 días de reposo; la incapacidad está por determinar")],
        riesgos: [],
        normas: [n("CCyCN-1744", "el daño debe acreditarlo quien lo invoca")],
      },
    ],
  },

  "ruiz-supermercado": {
    A: [
      {
        id: "A1",
        texto: "No había ningún cartel cerca del charco.",
        controvertido: 0,
        fuentes: [
          t("moyano", 3, "cerca del charco no había ningún cartel"),
          doc("D3", "la foto muestra el cartel plegado, a seis metros"),
          admite("ferreyra", 1, "el cartel estaba plegado y lejos del charco"),
        ],
        riesgos: [riesgo("moyano", 1, "dijo «creo que había un cartel más adelante»"), riesgo("moyano", 0, "estaba a diez metros")],
        normas: [n("LDC-5", "el servicio no puede poner en riesgo al consumidor"), n("CN-42", "derecho a la seguridad en la relación de consumo")],
      },
      {
        id: "A2",
        texto: "El líquido estuvo en el piso mucho tiempo sin que nadie lo secara.",
        controvertido: 1,
        fuentes: [
          doc("D1", "última limpieza a las 10:00, sin anotar el derrame"),
          t("moyano", 2, "un charco grande, con marcas de carros"),
          admite("ferreyra", 2, "en diez minutos no secó ni desvió a nadie"),
        ],
        riesgos: [riesgo("moyano", 0, "estaba a diez metros")],
        normas: [n("LDC-40", "responde quien presta el servicio por el daño que causa")],
      },
      {
        id: "A3",
        texto: "El supermercado perdió la grabación que debía aportar: corresponde daño punitivo.",
        controvertido: 3,
        enAlegato: true,
        fuentes: [doc("D2", "la cámara se sobrescribió pese al reclamo")],
        riesgos: [],
        normas: [n("LDC-53", "el proveedor debe aportar la prueba que tiene en su poder"), n("LDC-52bis", "multa civil ante la conducta reprochable del proveedor")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "El repositor señalizó el derrame apenas lo vio.",
        controvertido: 0,
        fuentes: [
          t("ferreyra", 0, "vio el derrame a las 11:10 y fue por el cartel"),
          t("ferreyra", 1, "puso el cartel antes de buscar el secador"),
          admite("moyano", 1, "dijo que había un cartel más adelante"),
        ],
        riesgos: [riesgo("ferreyra", 1, "la foto muestra el cartel plegado y lejos"), riesgo("ferreyra", 0, "depende de la demandada")],
        normas: [n("LDC-5", "la seguridad exigible incluye advertir el riesgo")],
      },
      {
        id: "B2",
        texto: "La actora caminaba mirando el celular.",
        controvertido: 2,
        fuentes: [t("ferreyra", 3, "tenía el celular en la mano"), admite("moyano", 2, "no recuerda qué hacía la actora con las manos")],
        riesgos: [riesgo("ferreyra", 3, "vio el celular después de la caída, no antes")],
        normas: [n("CCyCN-1729", "el hecho de la víctima limita o excluye la responsabilidad")],
      },
      {
        id: "B3",
        texto: "No hubo una conducta grave que justifique el daño punitivo.",
        controvertido: 3,
        enAlegato: true,
        fuentes: [t("ferreyra", 1, "puso el cartel antes de buscar el secador")],
        riesgos: [],
        normas: [n("LDC-52bis", "la multa civil no procede ante un simple incumplimiento")],
      },
    ],
  },

  "acosta-robo": {
    A: [
      {
        id: "A1",
        texto: "Lucía Benítez vio de frente a quien le robó.",
        controvertido: 0,
        fuentes: [t("benitez", 1, "se le acercó de frente y le sacó el celular"), t("benitez", 3, "reconoció a Acosta en la rueda")],
        riesgos: [
          riesgo("benitez", 0, "la parada estaba a oscuras"),
          riesgo("benitez", 2, "fueron cinco segundos y tenía miedo"),
          riesgo("benitez", 1, "primero dijo que no le vio la cara"),
        ],
        normas: [n("CP-164", "robo: apoderamiento con violencia sobre la persona")],
      },
      {
        id: "A2",
        texto: "Acosta fue aprehendido a dos cuadras, con la campera roja descripta.",
        controvertido: 0,
        fuentes: [
          t("funes", 0, "por radio: joven, campera roja"),
          t("funes", 1, "lo vio a dos cuadras, con campera roja"),
          doc("D1", "aprehendido a las 23:10"),
        ],
        riesgos: [riesgo("funes", 0, "la descripción no la tomó él"), riesgo("funes", 2, "Acosta caminaba, no corría")],
        normas: [],
        porque: "Ubica al imputado en el lugar y en el momento del hecho.",
      },
      {
        id: "A3",
        texto: "El reconocimiento en rueda fue categórico.",
        controvertido: 2,
        fuentes: [doc("D3", "«es él, estoy segura»"), t("benitez", 3, "está convencida de que fue él")],
        riesgos: [riesgo("benitez", 3, "Acosta era el único joven de la rueda")],
        normas: [],
        porque: "La identificación es el centro de la acusación.",
      },
    ],
    B: [
      {
        id: "B1",
        texto: "La víctima no pudo ver bien al autor: cinco segundos, a oscuras y con miedo.",
        controvertido: 1,
        fuentes: [
          doc("D2", "la luminaria estaba apagada desde marzo"),
          doc("D4", "primera declaración: «no le vi bien la cara»"),
          admite("benitez", 0, "la parada estaba a oscuras"),
          admite("benitez", 2, "duró cinco segundos y estaba asustada"),
        ],
        riesgos: [],
        normas: [n("CPPN-3", "la duda favorece al imputado")],
      },
      {
        id: "B2",
        texto: "La rueda fue sugestiva: Acosta era el único joven.",
        controvertido: 2,
        fuentes: [doc("D3", "Acosta, 19 años; los demás, de 35 a 50"), admite("benitez", 3, "admite que era el único joven")],
        riesgos: [],
        normas: [n("CN-18", "un reconocimiento inducido afecta el debido proceso")],
      },
      {
        id: "B3",
        texto: "Nada vincula a Acosta con el robo: no tenía el celular y venía de un cumpleaños.",
        controvertido: 0,
        fuentes: [
          doc("D1", "no se le encontró ningún celular"),
          admite("funes", 1, "no buscó el celular ni pidió cámaras"),
          t("peralta", 0, "estuvieron en un cumpleaños a ocho cuadras"),
          t("peralta", 2, "hay una foto con Brian a las 22:12"),
        ],
        riesgos: [riesgo("peralta", 0, "es amigo del imputado"), riesgo("peralta", 2, "la última foto es anterior al hecho")],
        normas: [n("CADH-82", "presunción de inocencia")],
      },
    ],
  },

  "carrizo-lesiones": {
    A: [
      {
        id: "A1",
        texto: "Carrizo provocó el conflicto: empujó a la novia de Paz dentro del bar.",
        controvertido: 2,
        fuentes: [
          t("epaz", 0, "Carrizo empujó a su novia al pasar"),
          doc("D4", "ya lo dijo en su declaración previa"),
          admite("sosa", 1, "no vio lo que pasó dentro del bar"),
        ],
        riesgos: [riesgo("epaz", 1, "admite que estaba enojado")],
        normas: [n("CP-34inc6", "sin falta de provocación suficiente no hay legítima defensa")],
      },
      {
        id: "A2",
        texto: "El golpe le fracturó la mandíbula: 45 días sin poder trabajar.",
        controvertido: 3,
        fuentes: [doc("D1", "fractura de mandíbula, 45 días de incapacidad"), t("epaz", 3, "se despertó en el hospital")],
        riesgos: [],
        normas: [n("CP-90", "lesiones graves: más de un mes de incapacidad laboral")],
      },
      {
        id: "A3",
        texto: "Paz tenía la botella porque estaba tomando, no para atacar.",
        controvertido: 1,
        fuentes: [t("epaz", 2, "tenía la botella porque estaba tomando"), doc("D4", "«tenía la botella porque estaba tomando»"), admite("sosa", 2, "no puede afirmar que la levantara")],
        riesgos: [
          riesgo("epaz", 2, "el video lo muestra acercándose rápido con algo en la mano"),
          riesgo("epaz", 0, "había tomado varias cervezas"),
          riesgo("epaz", 3, "dice que solo fue «a hablar»"),
        ],
        normas: [n("CP-34inc6", "sin agresión ilegítima no hay legítima defensa")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "Paz salió con una botella gritando que lo iba a matar.",
        controvertido: 1,
        fuentes: [
          t("sosa", 1, "agarró una botella y salió gritando «te voy a matar»"),
          doc("D2", "el video: se acerca rápido con algo en la mano"),
          admite("epaz", 2, "el video lo muestra acercándose con algo en la mano"),
          admite("epaz", 1, "admite que estaba enojado"),
        ],
        riesgos: [riesgo("sosa", 0, "Carrizo es cliente y deja buenas propinas"), riesgo("sosa", 2, "no afirma que levantara la botella")],
        normas: [n("CP-34inc6", "hubo una agresión ilegítima")],
      },
      {
        id: "B2",
        texto: "Carrizo retrocedió y dio un solo golpe: el medio fue racional.",
        controvertido: 3,
        fuentes: [
          t("sosa", 2, "retrocedió y le pegó una sola piña"),
          doc("D2", "el video: retrocede dos pasos y golpea"),
          doc("D1", "Carrizo tenía un corte compatible con vidrio"),
        ],
        riesgos: [riesgo("sosa", 0, "Carrizo es cliente habitual")],
        normas: [n("CP-34inc6", "necesidad racional del medio empleado")],
      },
      {
        id: "B3",
        texto: "Carrizo no provocó la agresión de manera suficiente.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [admite("epaz", 3, "dice que solo fue «a hablar»"), admite("epaz", 0, "había tomado varias cervezas")],
        riesgos: [riesgo("sosa", 1, "no vio el empujón previo")],
        normas: [n("CP-34inc6", "falta de provocación suficiente"), n("CP-35", "aun con exceso, la pena se reduce a la del delito culposo")],
      },
    ],
  },

  "romero-ruta12": {
    A: [
      {
        id: "A1",
        texto: "Romero transportaba casi tres kilos de marihuana detrás de su asiento.",
        controvertido: 0,
        fuentes: [
          t("godoy", 3, "tres paquetes; narcotest positivo"),
          doc("D1", "mochila detrás del asiento del conductor"),
          t("quiroga", 0, "2.870 g de sustancia compactada"),
          t("quiroga", 1, "es marihuana, con THC"),
        ],
        riesgos: [
          riesgo("godoy", 0, "abrió la mochila antes de que llegara el testigo"),
          riesgo("quiroga", 0, "precinto 00415 contra 00451 del acta"),
        ],
        normas: [n("LE-5incc", "transportar estupefacientes se pena con 4 a 15 años de prisión")],
      },
      {
        id: "A2",
        texto: "Romero sabía lo que llevaba.",
        controvertido: 0,
        fuentes: [
          t("godoy", 1, "estaba muy nervioso"),
          t("quiroga", 2, "el compactado es propio del transporte para la venta"),
          doc("D4", "el reglamento obliga a avisar los objetos olvidados"),
          admite("sosa", 0, "Romero no avisó a la base"),
        ],
        riesgos: [riesgo("godoy", 1, "revisó la mochila solo por el nerviosismo")],
        normas: [],
        porque: "El conocimiento no se ve: se prueba con indicios de la conducta.",
      },
      {
        id: "A3",
        texto: "No hay ningún pasajero que explique la mochila.",
        controvertido: 1,
        fuentes: [
          doc("D3", "el viaje figura terminado a las 21:20"),
          admite("sosa", 1, "el sistema registra lo que marca el chofer"),
          admite("sosa", 2, "el pasajero no aparece y nadie lo vio"),
        ],
        riesgos: [riesgo("godoy", 3, "no consultó a la remisería")],
        normas: [],
        porque: "Si la mochila no era de un pasajero, era del conductor.",
      },
    ],
    B: [
      {
        id: "B1",
        texto: "La mochila era de un pasajero que Romero levantó en la terminal.",
        controvertido: 1,
        fuentes: [
          t("sosa", 0, "viaje desde la terminal a las 21:05"),
          doc("D3", "registro del viaje del móvil 14"),
          admite("godoy", 2, "Romero dijo de entrada que era de un pasajero"),
          t("sosa", 4, "vive en Crespo y vuelve a casa por la ruta"),
        ],
        riesgos: [riesgo("sosa", 0, "no avisó a la base del objeto olvidado"), riesgo("sosa", 2, "el pasajero no aparece")],
        normas: [n("CPPF-11", "la duda favorece al imputado")],
      },
      {
        id: "B2",
        texto: "Nada prueba que Romero supiera qué había en la mochila.",
        controvertido: 0,
        fuentes: [
          admite("quiroga", 1, "no se buscaron huellas"),
          t("sosa", 2, "el segundo teléfono es el de la remisería"),
          t("sosa", 3, "cuatro años de trabajo sin problemas"),
          admite("godoy", 1, "revisó la mochila por el nerviosismo"),
        ],
        riesgos: [riesgo("sosa", 3, "es su encargada y le tiene aprecio")],
        normas: [n("CPPF-3", "nadie puede ser tratado como culpable sin pruebas legítimas")],
      },
      {
        id: "B3",
        texto: "El procedimiento no garantiza que la droga analizada sea la de la mochila.",
        controvertido: 2,
        fuentes: [
          admite("godoy", 0, "abrió la mochila antes de que llegara el testigo"),
          admite("quiroga", 0, "precinto 00415 contra 00451"),
          admite("quiroga", 2, "no sabe quién manipuló los elementos"),
        ],
        riesgos: [],
        normas: [
          n("CPPF-157", "la cadena de custodia debe resguardar la identidad de la prueba"),
          n("CPPF-138", "la requisa sin orden exige circunstancias previas objetivas"),
        ],
      },
    ],
  },
};
