// Contenido de LitigaSV (El Salvador). La otra edición tiene su propio archivo en src/ediciones/ar/casos.ts.
import type { Caso, Fuero } from "../../lib/types";

/**
 * Casos curados. Todos los nombres, empresas y hechos son ficticios.
 * Para sumar un caso, agregar un objeto que cumpla el tipo Caso.
 */
export const CASOS: Caso[] = [
  /* ===================== LABORAL ===================== */
  {
    id: "gomez-distribuidora",
    fuero: "laboral",
    caratula: "REF. 0219-2025 — GÓMEZ CONTRA DISTRIBUIDORA EL VOLCÁN, S.A. DE C.V., POR TERMINACIÓN DEL CONTRATO CON RESPONSABILIDAD PATRONAL",
    titulo: "La jornada que no figuraba en la planilla",
    resumen:
      "Una vendedora registrada a media jornada sostiene que trabajaba jornada completa y cobraba la diferencia en efectivo. Pidió que la regularizaran, la empresa se negó y ella dio por terminado el contrato con responsabilidad patronal.",
    dificultad: 1,
    duracionMin: 20,
    habilidades: ["directo", "contra", "fundamentacion"],
    partes: {
      A: {
        nombre: "Daniela Beatriz Gómez",
        rol: "Parte demandante (trabajadora)",
        pretension:
          "Que se declare terminado el contrato con responsabilidad patronal y se pague la indemnización del art. 58 CT sobre el salario real, más diferencias salariales, vacaciones y aguinaldo proporcionales.",
        teoria:
          "Gómez trabajaba jornada completa; el registro a media jornada ocultaba la realidad. Como no hay contrato escrito, se presumen ciertas las condiciones que ella alega (art. 413 CT). Negarse a regularizarla fue un incumplimiento grave del patrono (art. 53 CT, causal 9.ª), que le da derecho a ser indemnizada como si la hubieran despedido.",
        claves: [
          "No hay contrato escrito: se presumen ciertas las condiciones que alega la trabajadora (art. 413 CT).",
          "Los mensajes del encargado a las 17:45 prueban que la demandante estaba en la sucursal por la tarde.",
          "Henríquez depende hoy de la demandada: destacalo al valorar su testimonio.",
          "El efectivo que retribuye el trabajo es salario y entra en la base de la indemnización (art. 119 CT).",
        ],
      },
      B: {
        nombre: "Distribuidora El Volcán, S.A. de C.V.",
        rol: "Parte demandada (patrono)",
        pretension: "Que se absuelva a la empresa: no hubo un incumplimiento grave que justificara terminar el contrato.",
        teoria:
          "Gómez cumplía media jornada, como consta en los recibos que firmó sin reservas; eso desvirtúa la presunción del art. 413 CT. Quedarse algún día por su cuenta no convierte la jornada en completa, y la negativa a cambiar su registro no era un incumplimiento grave.",
        claves: [
          "Alfaro tiene un juicio pendiente contra la empresa y se fue en junio de 2024: no vio el último año.",
          "Los recibos están firmados por la demandante sin reserva alguna.",
          "Vio los sobres 'de lejos': preguntá por distancia y frecuencia.",
          "La causal exige un incumplimiento grave (art. 53 CT): argumentá que había vías menos drásticas.",
        ],
      },
    },
    hechos: [
      "Gómez ingresó el 1 de marzo de 2021 como vendedora en la sucursal Centro, en San Salvador. No hay contrato escrito.",
      "Los recibos de salario registran una jornada de 4 horas diarias y un salario de US$ 205 mensuales.",
      "El 2 de octubre de 2025 Gómez pidió por escrito que la registraran con su jornada completa y su salario real.",
      "La empresa respondió negando la jornada completa y los pagos en efectivo.",
      "El 10 de octubre de 2025 Gómez dio por terminado el contrato por incumplimiento grave del patrono y demandó dentro del plazo legal.",
    ],
    controvertidos: [
      "Duración real de la jornada de trabajo.",
      "Existencia de pagos en efectivo fuera de planilla.",
      "Si la negativa de la empresa fue un incumplimiento grave de sus obligaciones (art. 53 CT).",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Recibos de salario 2021-2025",
        ofrecidaPor: "B",
        contenido:
          "Recibos mensuales con jornada de 4 horas (8 a 12), cargo de vendedora y salario de US$ 205. Todos firmados por la demandante, sin reservas.",
      },
      {
        id: "D2",
        titulo: "Nota de la trabajadora y respuesta de la empresa",
        ofrecidaPor: "comun",
        contenido:
          "Nota del 2/10/2025, con copia al Ministerio de Trabajo, en la que la demandante pide que se la registre con jornada completa (8:30 a 17:30) y salario real, y que se cotice al Seguro Social sobre ese salario. Respuesta de la empresa del 6/10/2025: niega la jornada completa y los pagos fuera de planilla.",
      },
      {
        id: "D3",
        titulo: "Capturas del grupo de WhatsApp 'Ventas Centro'",
        ofrecidaPor: "A",
        contenido:
          "Mensajes del encargado Sergio Henríquez, en distintos días de 2025: '17:45 Dani, cerrá caja y mandame el parcial', '17:50 Dani, dejá la cortina a medio bajar'. Autenticadas ante notario.",
      },
      {
        id: "D4",
        titulo: "Requerimiento de exhibición de registros",
        ofrecidaPor: "A",
        contenido:
          "Requerida judicialmente la exhibición del registro de asistencia por huella, la empresa informó que 'el sistema no conserva registros anteriores a 2025' y no presentó los de 2025.",
      },
    ],
    testigos: [
      {
        id: "alfaro",
        nombre: "Marvin Alfaro",
        edad: 34,
        ocupacion: "Reponedor (ex empleado de la demandada)",
        ofrecidoPor: "A",
        relacion: "Excompañero de trabajo de la demandante. Tiene un juicio laboral propio contra la demandada.",
        sabe: [
          "Trabajé en la sucursal Centro desde enero de 2022 hasta junio de 2024.",
          "Yo entraba a las 8:30 y Daniela ya estaba abriendo la caja.",
          "Me iba a las 17:30 y Daniela se quedaba hasta el cierre.",
          "Vi al encargado Henríquez darle sobres a Daniela a fin de mes, dos o tres veces, en la bodega.",
          "Los vendedores comentaban que una parte del sueldo se pagaba 'en mano'.",
        ],
        noSabe: [
          "Cuánto dinero había en los sobres.",
          "Qué decían los recibos de Daniela.",
          "Qué pasó en la sucursal después de junio de 2024.",
        ],
        actitud: "Colaborador y seguro, algo resentido con la empresa. Si lo presionan, se pone a la defensiva.",
        debilidades: [
          "Tiene un juicio pendiente contra la demandada.",
          "Dejó de trabajar allí en junio de 2024: no presenció el último año de la relación.",
          "Vio los sobres a unos ocho metros, desde un estante, sin ver su contenido.",
          "Lo de los pagos 'en mano' lo sabe por comentarios de otros.",
        ],
      },
      {
        id: "henriquez",
        nombre: "Sergio Henríquez",
        edad: 46,
        ocupacion: "Encargado de la sucursal Centro",
        ofrecidoPor: "B",
        relacion: "Empleado actual de la demandada; fue jefe inmediato de la demandante.",
        sabe: [
          "Según el horario, Daniela trabajaba de 8 a 12.",
          "Algunos días Daniela se quedaba por la tarde 'por su cuenta', para sumar comisiones.",
          "Los recibos se firmaban todos los meses sin quejas.",
        ],
        noSabe: [
          "No sé nada de pagos en efectivo.",
          "No recuerdo quién atendía la caja por la tarde en 2025.",
        ],
        actitud: "Defensivo y cuidadoso; cuida su empleo. Ante preguntas concretas sobre los mensajes, duda.",
        debilidades: [
          "Depende laboralmente hoy de la demandada.",
          "Él mismo envió los mensajes de las 17:45 pidiéndole a Daniela que cerrara la caja.",
          "No puede explicar quién cerraba la caja si Daniela se iba a las 12.",
        ],
      },
    ],
    normas: ["CT-17", "CT-18", "CT-413", "CT-119", "CT-29", "CT-53", "CT-58", "CT-161", "CT-187", "CT-202", "CT-461", "CPCM-336", "CN-38"],
    origen: "curado",
  },
  {
    id: "sorto-farmacia",
    fuero: "laboral",
    caratula: "REF. 0347-2025 — SORTO CONTRA FARMACIAS DEL SOL, S.A. DE C.V., POR DESPIDO DE HECHO",
    titulo: "El faltante de caja",
    resumen:
      "Un cajero con seis años de servicio y sin sanciones fue despedido por 'pérdida de confianza' tras un arqueo con faltante. La clave del sistema era compartida y el gerente retiraba efectivo para proveedores.",
    dificultad: 2,
    duracionMin: 25,
    habilidades: ["contra", "teoria", "fundamentacion"],
    partes: {
      A: {
        nombre: "Carlos Matías Sorto",
        rol: "Parte demandante (trabajador)",
        pretension: "Indemnización por despido de hecho sin causa justificada (art. 58 CT), vacaciones y aguinaldo proporcionales y salarios caídos (art. 420 CT).",
        teoria:
          "Todo despido de hecho se presume sin justa causa: la empresa debe probar la causal (art. 55 CT). La pérdida de confianza exige un cargo de dirección, vigilancia o fiscalización que un cajero no ocupa (art. 50 CT, causal 3.ª); además, la caja y la clave eran compartidas y en seis años no hubo una sola sanción.",
        claves: [
          "La carta es genérica: la empresa debe precisar cuándo, cómo y dónde ocurrieron los hechos.",
          "El acta de arqueo no tiene la firma de Sorto y no se le pidió su versión.",
          "La clave 'caja1' la usaban dos personas: nadie puede atribuir el faltante.",
          "Expediente limpio en seis años: no hay negligencia reiterada (art. 50 CT, causal 2.ª).",
        ],
      },
      B: {
        nombre: "Farmacias del Sol, S.A. de C.V.",
        rol: "Parte demandada (patrono)",
        pretension: "Que se absuelva a la empresa: el despido tuvo causa legal.",
        teoria:
          "El cajero custodia el dinero: es un puesto de vigilancia y responsabilidad. Un faltante de US$ 460 en su turno de cierre lesiona por negligencia grave los intereses de la empresa (art. 50 CT, causal 9.ª) y justifica la pérdida de confianza (causal 3.ª).",
        claves: [
          "Sorto cerró la caja ese día: la custodia final era suya.",
          "El manejo de efectivo hace del cajero un puesto de confianza (art. 50 CT, causal 3.ª).",
          "Ríos es amiga del demandante y también usaba la clave: tiene interés en desviar.",
        ],
      },
    },
    hechos: [
      "Sorto ingresó el 3 de junio de 2019 como cajero de la sucursal Centro.",
      "El 14 de agosto de 2025 un arqueo detectó un faltante de US$ 460.",
      "El 18 de agosto de 2025 el gerente le entregó una carta de despido 'por pérdida de confianza'.",
      "Sorto no tenía sanciones disciplinarias previas.",
    ],
    controvertidos: [
      "Si el faltante es atribuible a Sorto.",
      "Si la empresa precisó los hechos de la causal que invoca: cuándo, cómo y dónde.",
      "Si se configura una causa legal de despido sin responsabilidad para el patrono (art. 50 CT).",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Carta de despido",
        ofrecidaPor: "comun",
        contenido:
          "'Por graves irregularidades en el manejo de caja que hacen perder la confianza depositada en usted, se le comunica que a partir de esta fecha queda despedido sin responsabilidad para la empresa.' Firmada por el gerente. No menciona fecha, monto ni hecho concreto.",
      },
      {
        id: "D2",
        titulo: "Acta de arqueo del 14/08/2025",
        ofrecidaPor: "B",
        contenido:
          "Faltante de US$ 460 en la caja 1. Firmada por el gerente Julio Merino y una testigo administrativa. No tiene la firma de Sorto.",
      },
      {
        id: "D3",
        titulo: "Expediente personal",
        ofrecidaPor: "A",
        contenido: "Sin sanciones en seis años. Dos notas de felicitación por atención al cliente (2021 y 2023).",
      },
      {
        id: "D4",
        titulo: "Informe del sistema de caja",
        ofrecidaPor: "A",
        contenido:
          "El usuario 'caja1' registra operaciones de dos terminales distintas en el turno de la tarde del 14/08. No hay usuarios individuales.",
      },
    ],
    testigos: [
      {
        id: "rios",
        nombre: "Natalia Ríos",
        femenina: true,
        edad: 29,
        ocupacion: "Cajera de la farmacia",
        ofrecidoPor: "A",
        relacion: "Compañera de turno del demandante; son amigos.",
        sabe: [
          "Matías y yo usábamos la misma clave, 'caja1'.",
          "El gerente a veces sacaba efectivo de la caja para pagar a proveedores, y no siempre dejaba vale.",
          "El 14 de agosto trabajé en la caja hasta las 18; después me fui a la sucursal Norte a cubrir a una compañera.",
          "Matías nunca tuvo problemas con la caja.",
        ],
        noSabe: [
          "Qué pasó en la caja después de las 18 del 14 de agosto.",
          "Si ese día el gerente sacó dinero.",
        ],
        actitud: "Nerviosa pero sincera. Si la acusan de mentir, se ofende.",
        debilidades: [
          "Es amiga del demandante.",
          "Usaba la misma clave: el faltante también podría atribuírsele.",
          "No estuvo en el cierre del 14 de agosto.",
        ],
      },
      {
        id: "merino",
        nombre: "Julio Merino",
        edad: 51,
        ocupacion: "Gerente de la farmacia",
        ofrecidoPor: "B",
        relacion: "Jefe del demandante; representante patronal de la demandada.",
        sabe: [
          "Hice el arqueo del 14 de agosto a las 21 y detecté el faltante.",
          "Matías cerró la caja ese día.",
          "Las cámaras de la zona de cajas no funcionaban desde julio.",
          "Alguna vez saqué efectivo para proveedores, siempre con vale.",
        ],
        noSabe: [
          "Dónde están los vales de los retiros de agosto.",
          "Por qué el acta no tiene la firma de Sorto.",
        ],
        actitud: "Seguro y algo soberbio. Se incomoda cuando le preguntan por sus propios retiros de efectivo.",
        debilidades: [
          "Él mismo sacaba efectivo de esa caja.",
          "El acta no tiene la firma del demandante y no se le pidió su versión.",
          "No hizo denuncia ni investigación interna.",
        ],
      },
    ],
    normas: ["CT-55", "CT-50", "CT-31", "CT-58", "CT-187", "CT-202", "CT-420", "CT-394", "CT-461", "CN-38"],
    origen: "curado",
  },

  /* ===================== CIVIL ===================== */
  {
    id: "hernandez-ceiba",
    fuero: "civil",
    caratula: "REF. 0451-2025 — HERNÁNDEZ CONTRA RAMÍREZ Y DISTRIBUIDORA LA CEIBA, S.A. DE C.V., POR DAÑOS Y PERJUICIOS",
    titulo: "La moto que llegó primero",
    resumen:
      "Una repartidora en moto chocó con el carro de una distribuidora en una intersección sin semáforo ni señal. Ella dice que llegó primero; la pericia estima que iba por encima del límite señalizado. Se discute quién debía ceder el paso, la imprudencia de la víctima y el lucro cesante.",
    dificultad: 2,
    duracionMin: 25,
    habilidades: ["contra", "fundamentacion", "teoria"],
    partes: {
      A: {
        nombre: "Gabriela Hernández",
        rol: "Parte demandante (lesionada)",
        pretension:
          "Indemnización por gastos médicos, lucro cesante (45 días sin trabajar) y daño moral, contra el conductor y la empresa propietaria del carro.",
        teoria:
          "Hernández se aproximó primero a la intersección y el carro entró sin detenerse: debía cederle el paso (art. 63 LTTTSV). El conductor actuó con negligencia (art. 2080 CC) y la distribuidora responde solidariamente porque usa el carro en su giro comercial (art. 36 LPEAT).",
        claves: [
          "A falta de señal, cede el paso quien llega después (art. 63 LTTTSV).",
          "La empresa responde solidariamente: el carro se usaba en su reparto (art. 36 LPEAT).",
          "Josué Alvarado trabaja para la demandada e iba revisando la tablet.",
          "Los ingresos de la aplicación acreditan el lucro cesante (art. 1427 CC).",
        ],
      },
      B: {
        nombre: "Óscar Ramírez y Distribuidora La Ceiba, S.A. de C.V.",
        rol: "Parte demandada (conductor y empresa propietaria)",
        pretension: "Que se desestime la demanda o, en subsidio, que se reduzca la indemnización por la imprudencia de la víctima.",
        teoria:
          "El carro ya había entrado a la intersección, como prueba el impacto en su costado: llegó primero. La moto circulaba a 45-55 km/h en una calle señalizada a 40, lo que hace presumir su culpa (art. 17 LPEAT); si hubiera responsabilidad, debe reducirse porque la víctima se expuso imprudentemente (art. 2081 CC).",
        claves: [
          "Pericia: la moto superaba el límite señalizado de 40 km/h (art. 17 LPEAT y art. 67 LTTTSV).",
          "Impacto en el costado delantero derecho: el carro ya estaba cruzando.",
          "Rivas estaba viendo el celular y levantó la vista por el frenazo.",
          "El lucro cesante de ingresos por aplicación exige prueba concreta (art. 1569 CC).",
        ],
      },
    },
    hechos: [
      "El 12 de marzo de 2025, cerca de las 19:40, chocaron en San Salvador una moto conducida por Hernández y un carro de reparto conducido por Óscar Ramírez.",
      "La intersección de la calle Los Almendros y el pasaje Las Flores no tiene semáforo ni señal de alto; la calle está señalizada a 40 km/h.",
      "El carro es propiedad de Distribuidora La Ceiba, S.A. de C.V.; Ramírez es su empleado y estaba en horario de reparto.",
      "Hernández sufrió una fractura de radio distal y fue operada.",
    ],
    controvertidos: [
      "Velocidad de la moto y su incidencia causal.",
      "Quién se aproximó primero a la intersección.",
      "Existencia y cuantía del lucro cesante.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Informe de tránsito de la PNC y croquis",
        ofrecidaPor: "comun",
        contenido:
          "Punto de impacto: costado delantero derecho del carro, cuando ya había avanzado sobre la mitad de la calzada. Calzada seca, buena visibilidad, alumbrado público encendido.",
      },
      {
        id: "D2",
        titulo: "Expediente clínico",
        ofrecidaPor: "A",
        contenido:
          "Fractura de radio distal derecho. Cirugía con placa. 45 días de incapacidad laboral. Secuela a determinar por peritaje médico.",
      },
      {
        id: "D3",
        titulo: "Peritaje de reconstrucción del accidente",
        ofrecidaPor: "comun",
        contenido:
          "Velocidad estimada de la moto al impacto: entre 45 y 55 km/h. Velocidad del carro: entre 15 y 25 km/h. Las luces de la moto funcionaban.",
      },
      {
        id: "D4",
        titulo: "Informe de la aplicación de reparto",
        ofrecidaPor: "A",
        contenido: "Ingresos de Hernández en los seis meses previos: promedio mensual de US$ 620.",
      },
    ],
    testigos: [
      {
        id: "rivas",
        nombre: "Ana Lucía Rivas",
        femenina: true,
        edad: 58,
        ocupacion: "Comerciante",
        ofrecidoPor: "A",
        relacion: "Tiene una tienda en la esquina. Conoce de vista a la demandante porque hace entregas en la colonia.",
        sabe: [
          "Estaba en la acera, frente a mi tienda, sobre la calle Los Almendros.",
          "Escuché un frenazo y el golpe.",
          "Vi que el carro no se detuvo antes de la esquina.",
          "La moto traía la luz encendida.",
        ],
        noSabe: [
          "A qué velocidad iba la moto.",
          "Qué hacía el conductor dentro del carro.",
        ],
        actitud: "Espontánea y platicadora; tiende a dar opiniones si la dejan.",
        debilidades: [
          "Estaba viendo el celular y levantó la vista por el frenazo.",
          "Conoce a la demandante.",
          "En la entrevista con la PNC dijo 'creo que el carro venía rápido', pero la pericia lo ubica a 15-25 km/h.",
        ],
        declaracionPrevia: "Creo que el carro venía rápido y no frenó; la muchacha no tuvo tiempo de nada.",
      },
      {
        id: "alvarado",
        nombre: "Josué Alvarado",
        edad: 24,
        ocupacion: "Auxiliar de ruta",
        ofrecidoPor: "B",
        relacion: "Empleado de la distribuidora demandada. Iba de acompañante en el carro.",
        sabe: [
          "Veníamos despacio, a unos 20 km/h.",
          "La moto 'apareció de golpe' por la calle Los Almendros, bien rápido.",
          "Don Óscar frenó apenas la vio.",
        ],
        noSabe: [
          "A qué distancia estaba la moto cuando el carro entró a la intersección.",
          "Si la moto traía las luces encendidas.",
        ],
        actitud: "Leal a la empresa, ensayado. Si lo confrontan con detalles, se contradice.",
        debilidades: [
          "Trabaja para la demandada.",
          "Iba revisando en la tablet la lista de entregas en el momento previo.",
          "Admite que no vieron la moto antes de entrar a la intersección.",
        ],
      },
    ],
    normas: ["LTTTSV-63", "LTTTSV-67", "LPEAT-17", "LPEAT-36", "CC-2065", "CC-2080", "CC-2073", "CC-2081", "CC-1427", "CC-1569", "LRDM-2", "LRDM-9", "CPCM-367", "CPCM-416"],
    origen: "curado",
  },
  {
    id: "martinez-supermercado",
    fuero: "civil",
    caratula: "REF. 0738-2025 — MARTÍNEZ DE FLORES CONTRA SUPERMERCADOS LA ESTRELLA, S.A. DE C.V., POR DAÑOS Y PERJUICIOS",
    titulo: "El charco del pasillo siete",
    resumen:
      "Una clienta de 67 años resbaló con detergente derramado en un supermercado y se fracturó la cadera. La empresa dice que había rótulo y que ella iba viendo el celular. La grabación del pasillo se 'sobrescribió'.",
    dificultad: 1,
    duracionMin: 20,
    habilidades: ["directo", "fundamentacion", "persuasion"],
    partes: {
      A: {
        nombre: "Rosa Elena Martínez de Flores",
        rol: "Parte demandante (consumidora)",
        pretension: "Indemnización por gastos médicos y de rehabilitación, y daño moral por la afectación de su proyecto de vida.",
        teoria:
          "Como clienta, era consumidora (art. 3 LPC) y el supermercado debía garantizar la seguridad de su local (art. 7 LPC). Dejó un charco más de una hora sin limpiar ni señalizar (art. 2080 CC) y no exhibió la grabación que tenía en su poder: los indicios permiten presumir el estado del pasillo (arts. 336 y 415 CPCM).",
        claves: [
          "Deber de seguridad en locales de uso público (art. 7 LPC).",
          "La última limpieza registrada fue a las 10:00 y la caída, a las 11:20.",
          "El video 'sobrescrito' es un indicio en contra de la proveedora (arts. 336 y 415 CPCM).",
          "Las huellas de carritos en el charco indican que llevaba tiempo en el piso.",
        ],
      },
      B: {
        nombre: "Supermercados La Estrella, S.A. de C.V.",
        rol: "Parte demandada (proveedora)",
        pretension: "Que se desestime la demanda o, en subsidio, que se reduzca la indemnización por la imprudencia de la víctima y se modere el daño moral.",
        teoria:
          "El reponedor señalizó el derrame apenas lo vio: el riesgo se informó (art. 6 LPC). La demandante caminaba viendo el celular y se expuso imprudentemente (art. 2081 CC). El daño moral no se presume: debe probarlo quien lo reclama (art. 11 LRDM).",
        claves: [
          "Imprudencia de la víctima: iba distraída (art. 2081 CC).",
          "La foto del hijo muestra un rótulo amarillo en el pasillo.",
          "Gutiérrez dijo antes que 'había un rótulo más adelante'.",
          "El daño moral debe probarlo quien lo reclama (art. 11 LRDM).",
        ],
      },
    },
    hechos: [
      "El 5 de junio de 2025, Rosa Elena Martínez de Flores compraba en la sucursal de Soyapango de Supermercados La Estrella.",
      "A las 11:20 cayó en el pasillo 7, donde había detergente derramado.",
      "Fue trasladada al hospital: fractura de cadera, cirugía y rehabilitación.",
      "Antes de la caída cuidaba a sus nietos por las tardes y caminaba sola a la iglesia.",
    ],
    controvertidos: [
      "Si había señalización visible del derrame.",
      "Cuánto tiempo estuvo el líquido en el piso.",
      "Si la demandante se expuso imprudentemente.",
      "Procedencia y monto del daño moral.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Bitácora de limpieza del 5/06/2025",
        ofrecidaPor: "A",
        contenido: "Pasillo 7: última limpieza registrada a las 10:00. No hay anotación del derrame.",
      },
      {
        id: "D2",
        titulo: "Informe sobre la cámara del pasillo 7",
        ofrecidaPor: "comun",
        contenido:
          "Requerida para exhibir la grabación, la empresa informó que el sistema 'se sobrescribe cada 72 horas' y que no se resguardó, aunque recibió el reclamo de la demandante al día siguiente.",
      },
      {
        id: "D3",
        titulo: "Foto tomada por el hijo de la demandante",
        ofrecidaPor: "B",
        contenido:
          "Tomada unos diez minutos después de la caída. Se ve un rótulo amarillo de 'piso mojado' cerrado, apoyado contra un estante al final del pasillo, a unos seis metros del charco.",
      },
      {
        id: "D4",
        titulo: "Expediente clínico",
        ofrecidaPor: "A",
        contenido: "Fractura de cuello de fémur izquierdo. Prótesis parcial de cadera. Rehabilitación de cuatro meses; al alta camina con bastón.",
      },
    ],
    testigos: [
      {
        id: "gutierrez",
        nombre: "Graciela Gutiérrez",
        femenina: true,
        edad: 52,
        ocupacion: "Docente",
        ofrecidoPor: "A",
        relacion: "Otra clienta del supermercado. No conocía a la demandante.",
        sabe: [
          "Estaba en el mismo pasillo, a unos diez metros.",
          "Vi a la señora resbalar y caer de lado.",
          "El charco era grande, con marcas de llantitas de carrito.",
          "Cerca del charco no había ningún rótulo.",
        ],
        noSabe: [
          "Si la señora iba viendo el celular al caer.",
          "Cuándo se derramó el líquido.",
        ],
        actitud: "Ordenada y precisa; se incomoda si le leen su declaración anterior.",
        debilidades: [
          "Estaba a unos diez metros.",
          "En su declaración ante la empresa dijo: 'creo que había un rótulo más adelante'.",
          "No recuerda qué hacía la demandante con las manos.",
        ],
        declaracionPrevia: "Creo que había un rótulo más adelante, pero cerca del charco no vi nada.",
      },
      {
        id: "lopez",
        nombre: "Brayan Ernesto López",
        edad: 24,
        ocupacion: "Reponedor",
        ofrecidoPor: "B",
        relacion: "Empleado actual de la demandada.",
        sabe: [
          "Vi el derrame a las 11:10 y fui a traer el rótulo.",
          "Puse el rótulo en el pasillo antes de ir por el trapeador.",
          "Cuando regresé con el trapeador, la señora ya estaba en el piso.",
          "Vi que la señora tenía el celular en la mano después de la caída.",
        ],
        noSabe: [
          "Cuándo se derramó el detergente.",
          "Por qué el derrame no figura en la bitácora.",
        ],
        actitud: "Joven, nervioso, quiere quedar bien con la empresa.",
        debilidades: [
          "Depende laboralmente de la demandada.",
          "La foto muestra el rótulo cerrado y lejos del charco.",
          "En diez minutos no secó el piso ni pidió que desviaran a los clientes.",
          "Vio el celular después de la caída, no antes.",
        ],
      },
    ],
    normas: ["CN-2", "CN-101", "LPC-3", "LPC-4", "LPC-6", "LPC-7", "LPC-35", "LPC-150", "CC-2080", "CC-2081", "CC-1569", "LRDM-2", "LRDM-3", "LRDM-11", "LRDM-15", "CPCM-336", "CPCM-415", "CPCM-416"],
    origen: "curado",
  },

  /* ===================== PENAL ===================== */
  {
    id: "mejia-robo",
    fuero: "penal",
    caratula: "REF. 1482-2025 — CONTRA KEVIN ALEXANDER MEJÍA, POR ROBO",
    titulo: "Una cara en la oscuridad",
    resumen:
      "A una enfermera le quitaron el celular de un empujón en una parada de buses, de noche y sin alumbrado. Tres semanas después reconoció al imputado en una rueda de personas. El celular no apareció. Todo depende de la identificación.",
    dificultad: 2,
    duracionMin: 30,
    habilidades: ["contra", "teoria", "objeciones"],
    partes: {
      A: {
        nombre: "Fiscalía General de la República",
        rol: "Fiscalía",
        pretension: "Sentencia condenatoria contra Kevin Alexander Mejía como autor de robo (art. 212 CP).",
        teoria:
          "La víctima vio a su agresor de frente, lo describió y lo reconoció sin dudar en la rueda de personas. Mejía fue capturado cuarenta minutos después a dos cuadras, con la chumpa roja descrita. El empujón con que le quitó el teléfono es violencia sobre la persona: hay robo y no un simple arrebato.",
        claves: [
          "La víctima reconoció a Mejía con seguridad en la rueda, ante el juez y con la defensa presente (arts. 253 y 255 CPP).",
          "Proximidad en tiempo y lugar de la captura.",
          "La coartada de Peralta no cubre la hora del hecho: su última foto es de las 22:12.",
          "El empujón es violencia sobre la persona: encuadra en el art. 212 CP.",
        ],
      },
      B: {
        nombre: "Kevin Alexander Mejía",
        rol: "Defensa",
        pretension: "Sentencia absolutoria.",
        teoria:
          "Es un error de identificación: cinco segundos, sin luz y con miedo. La víctima primero dijo que no le vio la cara, la rueda no se hizo con personas de apariencia semejante y no hay celular. La duda favorece al imputado.",
        claves: [
          "La luminaria de la parada estaba fuera de servicio desde marzo (informe de la alcaldía).",
          "Primera declaración: «no le vi bien la cara», y habló de una chumpa oscura.",
          "En la rueda, los otros tres tenían entre 35 y 50 años y Mejía 19: no eran de apariencia semejante (art. 255 CPP).",
          "La «chumpa roja» la aportó un tendero que nunca declaró.",
          "In dubio pro reo (art. 7 CPP) y presunción de inocencia (art. 12 Cn.).",
        ],
      },
    },
    hechos: [
      "El 18 de abril de 2025, cerca de las 22:30, un hombre empujó a Karla Lucía Benítez en una parada de buses de San Salvador y le quitó el celular de la mano.",
      "A las 23:10 una patrulla de la Policía Nacional Civil capturó a Kevin Alexander Mejía a dos cuadras del lugar.",
      "Mejía no tenía el celular.",
      "El 9 de mayo de 2025, ante el juez de instrucción, Benítez reconoció a Mejía en una rueda de personas.",
    ],
    controvertidos: [
      "Identidad del autor.",
      "Condiciones de percepción de la víctima.",
      "Regularidad del reconocimiento en rueda de personas.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Acta de captura",
        ofrecidaPor: "A",
        contenido:
          "Capturado a las 23:10 por coincidir con la descripción transmitida por radio ('joven, chumpa roja'). Se le encuentran $40 en efectivo. No se encuentra ningún celular.",
      },
      {
        id: "D2",
        titulo: "Informe de la alcaldía sobre alumbrado público",
        ofrecidaPor: "B",
        contenido: "La luminaria de la parada estaba fuera de servicio desde el 2 de marzo de 2025.",
      },
      {
        id: "D3",
        titulo: "Acta de reconocimiento en rueda de personas",
        ofrecidaPor: "A",
        contenido:
          "Rueda de cuatro personas ante el juez de instrucción, con la defensa presente. Mejía tiene 19 años; los otros tres integrantes, entre 35 y 50. En el interrogatorio previo, la víctima dijo que no lo había visto antes ni en persona ni en fotos. Señaló a Mejía: 'es él, estoy segura'.",
      },
      {
        id: "D4",
        titulo: "Primera declaración de la víctima (delegación de la PNC, 18/04/2025)",
        ofrecidaPor: "B",
        contenido: "'Era un muchacho alto, con capucha. No le vi bien la cara. Andaba una chumpa oscura. Todo fue bien rápido.'",
      },
    ],
    testigos: [
      {
        id: "benitez",
        nombre: "Karla Lucía Benítez",
        femenina: true,
        edad: 41,
        ocupacion: "Enfermera",
        ofrecidoPor: "A",
        relacion: "Víctima del hecho.",
        sabe: [
          "Esperaba el bus después de mi turno en el hospital.",
          "Un muchacho se me acercó de frente, me empujó y me quitó el celular de la mano.",
          "El muchacho salió corriendo hacia el parque.",
          "En la rueda reconocí a Mejía y estoy convencida de que fue él.",
          "Todo duró unos segundos.",
        ],
        noSabe: [
          "Quién dio la descripción de la chumpa roja.",
          "Qué pasó con su celular.",
        ],
        actitud: "Firme y angustiada. Si le marcan contradicciones, insiste en que 'esa cara no se me olvida'.",
        debilidades: [
          "La parada estaba a oscuras.",
          "En su primera declaración dijo que no le vio bien la cara y habló de una chumpa oscura, no roja.",
          "El hecho duró unos cinco segundos y estaba asustada.",
          "En la rueda, Mejía era el único joven.",
        ],
        declaracionPrevia: "Era un muchacho alto, con capucha. No le vi bien la cara. Andaba una chumpa oscura.",
      },
      {
        id: "portillo",
        nombre: "Agente Diego Portillo",
        edad: 31,
        ocupacion: "Agente de la Policía Nacional Civil",
        ofrecidoPor: "A",
        relacion: "Agente que realizó la captura.",
        sabe: [
          "Recibí por radio la descripción: joven, chumpa roja.",
          "Vi a Mejía caminando rápido a dos cuadras de la parada, con chumpa roja.",
          "Lo capturé a las 23:10; andaba $40 y no tenía celular.",
        ],
        noSabe: [
          "Quién aportó la descripción por radio; creo que fue el dueño de una tienda.",
          "Si se revisaron cámaras de la zona.",
          "Si se buscó el celular en el trayecto.",
        ],
        actitud: "Profesional, formal, responde lo justo.",
        debilidades: [
          "La descripción no la tomó él; el informante no declaró.",
          "No buscó el celular ni pidió las cámaras.",
          "Mejía «caminaba rápido», no corría.",
        ],
      },
      {
        id: "peralta",
        nombre: "Gerson Peralta",
        edad: 20,
        ocupacion: "Auxiliar de albañil",
        ofrecidoPor: "B",
        relacion: "Amigo del imputado.",
        sabe: [
          "Esa noche estuvimos en un cumpleaños a ocho cuadras de la parada.",
          "Kevin se fue del cumpleaños tarde, después de las diez y media.",
          "Hay fotos del cumpleaños con Kevin, una de las 22:12.",
        ],
        noSabe: [
          "La hora exacta en que Kevin se fue.",
          "Qué hizo Kevin después de irse.",
        ],
        actitud: "Leal, informal, se enreda con las horas.",
        debilidades: [
          "Es amigo del imputado.",
          "Había tomado alcohol.",
          "La última foto con Kevin es de las 22:12, antes del hecho.",
        ],
      },
    ],
    normas: ["CP-212", "CP-208", "CPP-253", "CPP-254", "CPP-255", "CPP-179", "CPP-209", "CPP-6", "CPP-7", "CN-12", "CADH-82"],
    origen: "curado",
  },
  {
    id: "cornejo-lesiones",
    fuero: "penal",
    tribunal: "jurado",
    caratula: "REF. 2207-2025 — CONTRA ROBERTO ANTONIO CORNEJO, POR LESIONES GRAVES",
    titulo: "La botella en la acera",
    resumen:
      "A la salida de un bar de Santa Tecla, Cornejo le fracturó la mandíbula a Paz de un golpe. La defensa sostiene que Paz lo atacó con una botella. Decide un jurado de cinco personas. Un video parcial y una mesera que vio el comienzo son la clave.",
    dificultad: 3,
    duracionMin: 30,
    habilidades: ["teoria", "fundamentacion", "persuasion"],
    partes: {
      A: {
        nombre: "Fiscalía General de la República",
        rol: "Fiscalía",
        pretension: "Veredicto de culpabilidad de Roberto Antonio Cornejo por lesiones graves (art. 143 CP).",
        teoria:
          "Cornejo provocó el conflicto empujando a la novia de Paz y luego le pegó con una violencia que lo dejó cuarenta y cinco días incapacitado. No hubo una agresión que justificara ese golpe.",
        claves: [
          "Incapacidad de 45 días según Medicina Legal: más de veinte días, lesiones graves (art. 143 CP).",
          "Provocación previa: Cornejo empujó a la novia de Paz (art. 27 num. 2 CP, letra c).",
          "No se probó que Paz blandiera la botella como arma.",
          "Sosa trabaja en el bar donde Cornejo es cliente frecuente y deja buenas propinas: indagá ese vínculo.",
        ],
      },
      B: {
        nombre: "Roberto Antonio Cornejo",
        rol: "Defensa",
        pretension: "Veredicto de inocencia: actuó en legítima defensa (art. 27 num. 2 CP).",
        teoria:
          "Paz salió del bar con una botella gritando que lo iba a matar. Cornejo retrocedió y lo frenó con un solo golpe de puño: hubo agresión ilegítima, la defensa fue razonablemente necesaria y él no la provocó de modo suficiente.",
        claves: [
          "Video: Paz avanza rápido con un objeto en la mano; Cornejo retrocede.",
          "Corte en el antebrazo de Cornejo compatible con vidrio.",
          "Un solo golpe de puño frente a una botella: defensa razonable.",
          "Un empujón previo no es provocación «suficiente».",
          "En subsidio, el exceso en la defensa atenúa la pena (art. 29 num. 2 CP).",
        ],
      },
    },
    hechos: [
      "El 2 de febrero de 2025, cerca de las 3:00, Cornejo golpeó con el puño a Esteban Paz en la acera del bar El Farol, en Santa Tecla.",
      "Paz cayó y sufrió una fractura de mandíbula.",
      "El reconocimiento médico forense determinó 45 días de incapacidad.",
    ],
    controvertidos: [
      "Quién inició la agresión.",
      "Si Paz usaba la botella como arma.",
      "Si hubo provocación suficiente por parte de Cornejo.",
      "Si la defensa empleada fue razonablemente necesaria.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Reconocimiento médico forense (Instituto de Medicina Legal)",
        ofrecidaPor: "comun",
        contenido:
          "Paz: fractura de mandíbula, 45 días de incapacidad. Cornejo: corte superficial en el antebrazo izquierdo, compatible con vidrio.",
      },
      {
        id: "D2",
        titulo: "Video de la cámara del bar",
        ofrecidaPor: "B",
        contenido:
          "Doce segundos, sin audio, ángulo parcial. Paz se acerca rápido con un objeto en la mano derecha (no se distingue qué es). Cornejo retrocede dos pasos y golpea. Paz cae.",
      },
      {
        id: "D3",
        titulo: "Acta de inspección y recolección de evidencia",
        ofrecidaPor: "A",
        contenido: "Botella de vidrio quebrada en la acera. No se hizo análisis de huellas.",
      },
      {
        id: "D4",
        titulo: "Entrevista previa de Paz",
        ofrecidaPor: "B",
        contenido: "'Salí a reclamarle porque había empujado a mi novia adentro del bar. Andaba la botella porque estaba tomando.'",
      },
    ],
    testigos: [
      {
        id: "epaz",
        nombre: "Esteban Paz",
        edad: 27,
        ocupacion: "Electricista",
        ofrecidoPor: "A",
        relacion: "Víctima.",
        sabe: [
          "Adentro del bar, Cornejo empujó a mi novia al pasar.",
          "Salí a la acera a reclamarle.",
          "Andaba una botella de cerveza en la mano porque estaba tomando.",
          "Cornejo me pegó un puñetazo y me desperté en el hospital.",
        ],
        noSabe: [
          "Cómo se quebró la botella.",
          "Cómo se cortó Cornejo el brazo.",
        ],
        actitud: "Enojado; minimiza su propia conducta. Si lo presionan con el video, se pone agresivo.",
        debilidades: [
          "Se había tomado varias cervezas.",
          "Admite que estaba enojado.",
          "El video lo muestra acercándose rápido con algo en la mano.",
          "Dice que solo fue 'a hablar'.",
        ],
        declaracionPrevia: "Salí a reclamarle porque había empujado a mi novia adentro del bar. Andaba la botella porque estaba tomando.",
      },
      {
        id: "sosa",
        nombre: "Camila Sosa",
        femenina: true,
        edad: 25,
        ocupacion: "Mesera del bar El Farol",
        ofrecidoPor: "B",
        relacion: "Trabajadora del bar; Cornejo es cliente frecuente.",
        sabe: [
          "Estaba en la puerta del bar.",
          "Vi a Paz agarrar una botella de una mesa y salir gritando 'te voy a matar'.",
          "Vi a Cornejo retroceder y pegarle un solo puñetazo.",
        ],
        noSabe: [
          "Qué pasó adentro entre Cornejo y la novia de Paz.",
          "Si Paz levantó la botella para golpear.",
        ],
        actitud: "Tranquila y clara, algo protectora con Cornejo.",
        debilidades: [
          "Cornejo es cliente frecuente y deja buenas propinas.",
          "No vio el empujón previo dentro del bar.",
          "No puede afirmar que Paz levantara la botella.",
        ],
      },
    ],
    normas: ["CP-143", "CP-142", "CP-27num2", "CP-29num2", "CP-28", "CPP-52", "CPP-412", "CPP-209", "CPP-6", "CN-12"],
    origen: "curado",
  },
];

/**
 * Materias. "audiencia" es la audiencia oral que se simula; "femenino" ajusta el artículo ("a la vista pública").
 * En penal decide un Tribunal de Sentencia unipersonal, salvo los casos marcados con tribunal "jurado" (art. 52 CPP).
 */
export const FUEROS: Record<Fuero, { nombre: string; audiencia: string; femenino: boolean; partes: Record<"A" | "B", string> }> = {
  laboral: {
    nombre: "Laboral",
    audiencia: "Audiencia de prueba",
    femenino: true,
    partes: { A: "Parte demandante", B: "Parte demandada" },
  },
  civil: {
    nombre: "Civil",
    audiencia: "Audiencia probatoria",
    femenino: true,
    partes: { A: "Parte demandante", B: "Parte demandada" },
  },
  penal: {
    nombre: "Penal",
    audiencia: "Vista pública",
    femenino: true,
    partes: { A: "Fiscalía", B: "Defensa" },
  },
};

export function buscarCaso(id: string, extra: Caso[] = []): Caso | undefined {
  return CASOS.find((c) => c.id === id) ?? extra.find((c) => c.id === id);
}
