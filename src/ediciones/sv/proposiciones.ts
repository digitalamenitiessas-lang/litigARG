// Contenido de LitigaSV (El Salvador). La otra edición tiene su propio archivo en src/ediciones/ar/proposiciones.ts.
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
          t("alfaro", 1, "ya estaba abriendo la caja a las 8:30"),
          t("alfaro", 2, "se quedaba hasta el cierre"),
          doc("D3", "Henríquez le escribía a las 17:45: «Dani, cerrá caja»"),
          doc("D4", "la empresa no presentó el registro de asistencia"),
          admite("henriquez", 1, "él mismo le pedía que cerrara la caja a las 17:45"),
        ],
        riesgos: [riesgo("alfaro", 1, "se fue en junio de 2024: no vio el último año"), riesgo("alfaro", 0, "tiene un juicio contra la empresa")],
        normas: [n("CT-413", "sin contrato escrito, se presumen ciertas las condiciones que alega la trabajadora"), n("CPCM-336", "la empresa debía exhibir los registros que tiene en su poder")],
      },
      {
        id: "A2",
        texto: "Cobraba la diferencia en efectivo, en sobres.",
        controvertido: 1,
        fuentes: [t("alfaro", 3, "vio sobres a fin de mes, en la bodega"), t("alfaro", 4, "se comentaba que una parte se pagaba «en mano»")],
        riesgos: [riesgo("alfaro", 2, "vio los sobres a ocho metros, sin ver el contenido"), riesgo("alfaro", 3, "lo de «en mano» lo sabe de oídas")],
        normas: [n("CT-119", "el efectivo que retribuye el trabajo es salario y entra en la base de la indemnización")],
      },
      {
        id: "A3",
        texto: "Negarse a regularizarla fue un incumplimiento grave del patrono.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [doc("D2", "pidió regularizarse y la empresa negó todo")],
        riesgos: [],
        normas: [n("CT-53", "el incumplimiento grave del patrono da derecho a indemnización"), n("CT-29", "el patrono debe pagar el salario íntegro y cotizar sobre él")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "Gómez trabajaba media jornada, de 8 a 12.",
        controvertido: 0,
        fuentes: [
          doc("D1", "recibos de 4 horas, firmados sin reservas"),
          t("henriquez", 0, "según el horario, de 8 a 12"),
          t("henriquez", 1, "por la tarde se quedaba por su cuenta"),
          admite("alfaro", 1, "no vio el último año de la relación"),
        ],
        riesgos: [
          riesgo("henriquez", 1, "él mismo mandaba los mensajes de las 17:45"),
          riesgo("henriquez", 2, "no sabe quién cerraba la caja si ella se iba a las 12"),
          riesgo("henriquez", 0, "hoy depende de la empresa"),
        ],
        normas: [n("CT-461", "el juez valora en conjunto los recibos y los testimonios")],
      },
      {
        id: "B2",
        texto: "No hubo pagos en efectivo fuera de planilla.",
        controvertido: 1,
        fuentes: [
          doc("D1", "recibos firmados todos los meses, sin reservas"),
          admite("alfaro", 2, "vio los sobres de lejos, sin ver qué había"),
          admite("alfaro", 3, "lo de «en mano» lo sabe por comentarios"),
        ],
        riesgos: [riesgo("henriquez", 0, "hoy depende de la empresa")],
        normas: [n("CT-461", "un testimonio de oídas pesa poco con sana crítica")],
      },
      {
        id: "B3",
        texto: "La negativa no fue un incumplimiento grave: había vías menos drásticas.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [t("henriquez", 2, "los recibos se firmaban sin quejas")],
        riesgos: [],
        normas: [n("CT-53", "la causal exige un incumplimiento grave del patrono")],
      },
    ],
  },

  "sorto-farmacia": {
    A: [
      {
        id: "A1",
        texto: "El faltante no puede atribuirse a Sorto: la caja y la clave eran compartidas.",
        controvertido: 0,
        fuentes: [
          t("rios", 0, "usaban la misma clave, «caja1»"),
          t("rios", 1, "el gerente sacaba efectivo sin dejar vale"),
          doc("D4", "«caja1» operó desde dos terminales ese turno"),
          admite("merino", 0, "él mismo sacaba efectivo de esa caja"),
        ],
        riesgos: [riesgo("rios", 0, "es amiga del demandante"), riesgo("rios", 2, "no estuvo en el cierre del 14 de agosto")],
        normas: [n("CT-55", "el despido se presume sin justa causa: la empresa debe probar la causal")],
      },
      {
        id: "A2",
        texto: "La carta no dice qué hizo, ni cuándo, ni cuánto.",
        controvertido: 1,
        enAlegato: true,
        fuentes: [doc("D1", "«graves irregularidades», sin fecha ni monto")],
        riesgos: [],
        normas: [n("CT-394", "la excepción debe oponerse en forma expresa y precisar los hechos")],
      },
      {
        id: "A3",
        texto: "Sorto no incurrió en negligencia reiterada ni ocupaba un cargo de confianza.",
        controvertido: 2,
        fuentes: [
          doc("D3", "seis años sin sanciones y dos felicitaciones"),
          t("rios", 3, "nunca tuvo problemas con la caja"),
          admite("merino", 1, "no se le pidió su versión"),
          admite("merino", 2, "no hubo denuncia ni investigación interna"),
        ],
        riesgos: [riesgo("rios", 0, "es amiga del demandante")],
        normas: [n("CT-50", "la pérdida de confianza exige un cargo de dirección, vigilancia o fiscalización")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "Sorto cerró la caja el día del faltante.",
        controvertido: 0,
        fuentes: [
          t("merino", 1, "Matías cerró la caja ese día"),
          t("merino", 0, "el arqueo de las 21 dio el faltante"),
          doc("D2", "acta de arqueo: faltan US$ 460"),
          admite("rios", 2, "ella no estuvo en el cierre"),
        ],
        riesgos: [riesgo("merino", 0, "él mismo sacaba efectivo"), riesgo("merino", 1, "el acta no tiene la firma del demandante")],
        normas: [n("CT-31", "el trabajador debe desempeñar su labor con diligencia")],
      },
      {
        id: "B2",
        texto: "La carta comunicó una causa concreta: irregularidades en la caja.",
        controvertido: 1,
        enAlegato: true,
        fuentes: [doc("D1", "invoca el manejo de caja y la pérdida de confianza")],
        riesgos: [],
        normas: [n("CT-50", "la empresa invocó una causal legal identificable")],
      },
      {
        id: "B3",
        texto: "Un faltante de US$ 460 lesiona los intereses de la empresa y destruye la confianza.",
        controvertido: 2,
        fuentes: [doc("D2", "faltante de US$ 460 en su turno"), t("merino", 0, "detectó el faltante en el arqueo")],
        riesgos: [riesgo("merino", 2, "no hizo denuncia ni investigación interna")],
        normas: [n("CT-50", "la negligencia grave que perjudica al patrono justifica el despido")],
      },
    ],
  },

  "hernandez-ceiba": {
    A: [
      {
        id: "A1",
        texto: "Hernández se aproximó primero y el carro no se detuvo antes de la intersección.",
        controvertido: 1,
        fuentes: [t("rivas", 2, "el carro no se detuvo antes de la esquina"), admite("alvarado", 2, "no vieron la moto antes de entrar a la intersección")],
        riesgos: [riesgo("rivas", 0, "veía el celular hasta el frenazo"), riesgo("rivas", 1, "conoce a la demandante")],
        normas: [n("LTTTSV-63", "sin señal, cede el paso quien llega después"), n("LPEAT-36", "la empresa que usa el carro en su giro responde solidariamente")],
      },
      {
        id: "A2",
        texto: "La moto era visible y el conductor no la vio a tiempo.",
        controvertido: 0,
        fuentes: [
          t("rivas", 3, "la moto traía la luz encendida"),
          doc("D3", "las luces de la moto funcionaban"),
          admite("alvarado", 1, "iban revisando la tablet"),
        ],
        riesgos: [riesgo("rivas", 2, "dijo que el carro venía rápido y la pericia la desmiente")],
        normas: [n("CC-2080", "responde quien causa el daño por negligencia"), n("LTTTSV-67", "el conductor debe atender las condiciones de la circulación")],
      },
      {
        id: "A3",
        texto: "Hernández dejó de ganar unos US$ 620 por mes durante su recuperación.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [doc("D4", "promedio de US$ 620 mensuales"), doc("D2", "45 días de incapacidad laboral")],
        riesgos: [],
        normas: [n("CC-1427", "la indemnización comprende el lucro cesante")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "La moto iba a 45-55 km/h en una calle señalizada a 40.",
        controvertido: 0,
        fuentes: [doc("D3", "pericia: entre 45 y 55 km/h"), t("alvarado", 1, "la moto apareció de golpe, bien rápido")],
        riesgos: [riesgo("alvarado", 0, "trabaja para la demandada"), riesgo("alvarado", 1, "iba revisando la tablet")],
        normas: [n("LPEAT-17", "exceder la velocidad hace presumir la culpa"), n("LTTTSV-67", "hay que respetar los límites de velocidad")],
      },
      {
        id: "B2",
        texto: "El carro ya había entrado a la intersección cuando llegó la moto.",
        controvertido: 1,
        fuentes: [
          doc("D1", "impacto en el costado del carro, pasada la mitad de la calzada"),
          t("alvarado", 0, "venían a unos 20 km/h"),
          t("alvarado", 2, "don Óscar frenó apenas la vio"),
          admite("rivas", 0, "levantó la vista recién con el frenazo"),
        ],
        riesgos: [riesgo("alvarado", 2, "admite que no la vieron antes de la intersección")],
        normas: [n("LTTTSV-63", "tenía prioridad quien se aproximó primero"), n("CC-2081", "si la víctima se expuso imprudentemente, se reduce la indemnización")],
      },
      {
        id: "B3",
        texto: "El lucro cesante no está probado más allá de los 45 días de incapacidad.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [doc("D2", "45 días de incapacidad; la secuela está por determinar")],
        riesgos: [],
        normas: [n("CC-1569", "el daño debe probarlo quien lo alega")],
      },
    ],
  },

  "martinez-supermercado": {
    A: [
      {
        id: "A1",
        texto: "No había ningún rótulo cerca del charco.",
        controvertido: 0,
        fuentes: [
          t("gutierrez", 3, "cerca del charco no había ningún rótulo"),
          doc("D3", "la foto muestra el rótulo cerrado, a seis metros"),
          admite("lopez", 1, "el rótulo estaba cerrado y lejos del charco"),
        ],
        riesgos: [riesgo("gutierrez", 1, "dijo «creo que había un rótulo más adelante»"), riesgo("gutierrez", 0, "estaba a diez metros")],
        normas: [n("LPC-7", "el local de uso público debe ser seguro"), n("LPC-6", "el riesgo debe informarse por medios apropiados")],
      },
      {
        id: "A2",
        texto: "El líquido estuvo en el piso mucho tiempo sin que nadie lo secara.",
        controvertido: 1,
        fuentes: [
          doc("D1", "última limpieza a las 10:00, sin anotar el derrame"),
          t("gutierrez", 2, "un charco grande, con marcas de carritos"),
          admite("lopez", 2, "en diez minutos no secó ni desvió a nadie"),
        ],
        riesgos: [riesgo("gutierrez", 0, "estaba a diez metros")],
        normas: [n("CC-2080", "responde quien causa el daño por negligencia"), n("CPCM-415", "los indicios permiten presumir cuánto tiempo estuvo el charco")],
      },
      {
        id: "A3",
        texto: "La caída le cambió la vida y la empresa dejó perder la grabación: corresponde daño moral.",
        controvertido: 3,
        enAlegato: true,
        fuentes: [doc("D4", "prótesis de cadera; camina con bastón"), doc("D2", "la cámara se sobrescribió pese al reclamo")],
        riesgos: [],
        normas: [n("LRDM-3", "la afectación del proyecto de vida da lugar a reparación"), n("LRDM-15", "la gravedad del hecho y la culpa pesan al fijar el monto")],
      },
    ],
    B: [
      {
        id: "B1",
        texto: "El reponedor señalizó el derrame apenas lo vio.",
        controvertido: 0,
        fuentes: [
          t("lopez", 0, "vio el derrame a las 11:10 y fue por el rótulo"),
          t("lopez", 1, "puso el rótulo antes de ir por el trapeador"),
          admite("gutierrez", 1, "dijo que había un rótulo más adelante"),
        ],
        riesgos: [riesgo("lopez", 1, "la foto muestra el rótulo cerrado y lejos"), riesgo("lopez", 0, "depende de la demandada")],
        normas: [n("LPC-6", "el riesgo se informó con un rótulo")],
      },
      {
        id: "B2",
        texto: "La demandante caminaba viendo el celular.",
        controvertido: 2,
        fuentes: [t("lopez", 3, "tenía el celular en la mano"), admite("gutierrez", 2, "no recuerda qué hacía la demandante con las manos")],
        riesgos: [riesgo("lopez", 3, "vio el celular después de la caída, no antes")],
        normas: [n("CC-2081", "si la víctima se expuso imprudentemente, se reduce la indemnización")],
      },
      {
        id: "B3",
        texto: "El daño moral no está probado y no puede presumirse.",
        controvertido: 3,
        enAlegato: true,
        fuentes: [doc("D4", "la rehabilitación terminó a los cuatro meses")],
        riesgos: [],
        normas: [n("LRDM-11", "la carga de probar el daño moral es de quien lo reclama")],
      },
    ],
  },

  "mejia-robo": {
    A: [
      {
        id: "A1",
        texto: "Karla Benítez vio de frente a quien le quitó el celular.",
        controvertido: 0,
        fuentes: [t("benitez", 1, "se le acercó de frente, la empujó y le quitó el celular"), t("benitez", 3, "reconoció a Mejía en la rueda")],
        riesgos: [
          riesgo("benitez", 0, "la parada estaba a oscuras"),
          riesgo("benitez", 2, "fueron cinco segundos y tenía miedo"),
          riesgo("benitez", 1, "primero dijo que no le vio la cara"),
        ],
        normas: [n("CP-212", "robo: apoderamiento con violencia sobre la persona")],
      },
      {
        id: "A2",
        texto: "Mejía fue capturado a dos cuadras, con la chumpa roja descrita.",
        controvertido: 0,
        fuentes: [
          t("portillo", 0, "por radio: joven, chumpa roja"),
          t("portillo", 1, "lo vio a dos cuadras, con chumpa roja"),
          doc("D1", "capturado a las 23:10"),
        ],
        riesgos: [riesgo("portillo", 0, "la descripción no la tomó él"), riesgo("portillo", 2, "Mejía caminaba, no corría")],
        normas: [],
        porque: "Ubica al imputado en el lugar y en el momento del hecho.",
      },
      {
        id: "A3",
        texto: "El reconocimiento en rueda fue categórico.",
        controvertido: 2,
        fuentes: [doc("D3", "«es él, estoy segura»"), t("benitez", 3, "está convencida de que fue él")],
        riesgos: [riesgo("benitez", 3, "Mejía era el único joven de la rueda")],
        normas: [n("CPP-253", "el reconocimiento identifica a quien la víctima dice haber visto")],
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
        normas: [n("CPP-7", "la duda favorece al imputado")],
      },
      {
        id: "B2",
        texto: "La rueda no cumplió la ley: Mejía era el único joven.",
        controvertido: 2,
        fuentes: [doc("D3", "Mejía, 19 años; los demás, de 35 a 50"), admite("benitez", 3, "admite que era el único joven")],
        riesgos: [],
        normas: [n("CPP-255", "la rueda exige personas de apariencia semejante")],
      },
      {
        id: "B3",
        texto: "Nada vincula a Mejía con el hecho: no tenía el celular y venía de un cumpleaños.",
        controvertido: 0,
        fuentes: [
          doc("D1", "no se le encontró ningún celular"),
          admite("portillo", 1, "no buscó el celular ni pidió cámaras"),
          t("peralta", 0, "estuvieron en un cumpleaños a ocho cuadras"),
          t("peralta", 2, "hay una foto con Kevin a las 22:12"),
        ],
        riesgos: [riesgo("peralta", 0, "es amigo del imputado"), riesgo("peralta", 2, "la última foto es anterior al hecho")],
        normas: [n("CN-12", "presunción de inocencia")],
      },
    ],
  },

  "cornejo-lesiones": {
    A: [
      {
        id: "A1",
        texto: "Cornejo provocó el conflicto: empujó a la novia de Paz dentro del bar.",
        controvertido: 2,
        fuentes: [
          t("epaz", 0, "Cornejo empujó a su novia al pasar"),
          doc("D4", "ya lo dijo en su entrevista previa"),
          admite("sosa", 1, "no vio lo que pasó dentro del bar"),
        ],
        riesgos: [riesgo("epaz", 1, "admite que estaba enojado")],
        normas: [n("CP-27num2", "quien provocó suficientemente la agresión no puede alegar legítima defensa")],
      },
      {
        id: "A2",
        texto: "El golpe le fracturó la mandíbula: 45 días de incapacidad.",
        controvertido: 3,
        fuentes: [doc("D1", "fractura de mandíbula, 45 días de incapacidad"), t("epaz", 3, "se despertó en el hospital")],
        riesgos: [],
        normas: [n("CP-143", "lesiones graves: más de veinte días de incapacidad")],
      },
      {
        id: "A3",
        texto: "Paz andaba la botella porque estaba tomando, no para atacar.",
        controvertido: 1,
        fuentes: [t("epaz", 2, "andaba la botella porque estaba tomando"), doc("D4", "«andaba la botella porque estaba tomando»"), admite("sosa", 2, "no puede afirmar que la levantara")],
        riesgos: [
          riesgo("epaz", 2, "el video lo muestra acercándose rápido con algo en la mano"),
          riesgo("epaz", 0, "se había tomado varias cervezas"),
          riesgo("epaz", 3, "dice que solo fue «a hablar»"),
        ],
        normas: [n("CP-27num2", "sin agresión ilegítima no hay legítima defensa")],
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
        riesgos: [riesgo("sosa", 0, "Cornejo es cliente y deja buenas propinas"), riesgo("sosa", 2, "no afirma que levantara la botella")],
        normas: [n("CP-27num2", "hubo una agresión ilegítima")],
      },
      {
        id: "B2",
        texto: "Cornejo retrocedió y dio un solo golpe: la defensa fue razonable.",
        controvertido: 3,
        fuentes: [
          t("sosa", 2, "retrocedió y le pegó un solo puñetazo"),
          doc("D2", "el video: retrocede dos pasos y golpea"),
          doc("D1", "Cornejo tenía un corte compatible con vidrio"),
        ],
        riesgos: [riesgo("sosa", 0, "Cornejo es cliente frecuente")],
        normas: [n("CP-27num2", "necesidad razonable de la defensa empleada")],
      },
      {
        id: "B3",
        texto: "Cornejo no provocó la agresión de manera suficiente.",
        controvertido: 2,
        enAlegato: true,
        fuentes: [admite("epaz", 3, "dice que solo fue «a hablar»"), admite("epaz", 0, "se había tomado varias cervezas")],
        riesgos: [riesgo("sosa", 1, "no vio el empujón previo")],
        normas: [n("CP-27num2", "no haber provocado suficientemente la agresión"), n("CP-29num2", "aun con exceso en la defensa, la pena se atenúa")],
      },
    ],
  },
};
