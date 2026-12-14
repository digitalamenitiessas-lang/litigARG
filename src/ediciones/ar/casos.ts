// Contenido de LitigARG (Argentina). La otra edición tiene su propio archivo en src/ediciones/sv/casos.ts.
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
    caratula: "GÓMEZ, DANIELA ROMINA c/ DISTRIBUIDORA DEL NORTE S.A. s/ DESPIDO",
    titulo: "La jornada que no figuraba en el recibo",
    resumen:
      "Una vendedora registrada a media jornada sostiene que trabajaba ocho horas y cobraba la diferencia en efectivo. Intimó la correcta registración, la empresa rechazó y ella se consideró despedida.",
    dificultad: 1,
    duracionMin: 20,
    habilidades: ["directo", "contra", "fundamentacion"],
    partes: {
      A: {
        nombre: "Daniela Romina Gómez",
        rol: "Parte actora (trabajadora)",
        pretension:
          "Indemnizaciones por despido indirecto (arts. 232, 233, 245 y 246 LCT) calculadas sobre la jornada completa y el salario real, más diferencias salariales.",
        teoria:
          "Gómez trabajaba jornada completa; el registro a media jornada ocultaba la realidad. La negativa de la empleadora a regularizar fue una injuria que impedía seguir la relación.",
        claves: [
          "La empresa no exhibió el registro de ingresos: invocá el art. 55 LCT.",
          "Los mensajes del encargado a las 17:45 prueban que la actora estaba en la sucursal por la tarde.",
          "Ledesma depende hoy de la demandada: destacalo al valorar su testimonio.",
          "Ante la duda en la apreciación de la prueba, el art. 9 LCT favorece a la trabajadora.",
        ],
      },
      B: {
        nombre: "Distribuidora del Norte S.A.",
        rol: "Parte demandada (empleadora)",
        pretension: "Rechazo de la demanda: el despido indirecto fue injustificado.",
        teoria:
          "Gómez cumplía media jornada, como consta en recibos firmados sin reservas. Quedarse algún día por voluntad propia no convierte la jornada en completa; el autodespido fue desproporcionado.",
        claves: [
          "Villalba tiene un juicio pendiente contra la empresa y se fue en junio de 2024: no vio el último año.",
          "Los recibos están firmados por la actora sin reserva alguna.",
          "Vio los sobres 'de lejos': preguntá por distancia y frecuencia.",
          "La injuria del art. 242 debe ser grave: argumentá que había vías menos drásticas.",
        ],
      },
    },
    hechos: [
      "Gómez ingresó el 1 de marzo de 2021 como vendedora en la sucursal Centro.",
      "Los recibos de sueldo registran una jornada de 4 horas diarias.",
      "El 2 de octubre de 2025 Gómez intimó por telegrama la registración de jornada completa y salario real, bajo apercibimiento de considerarse despedida.",
      "La empresa respondió por carta documento negando la jornada completa y los pagos en efectivo.",
      "El 10 de octubre de 2025 Gómez se consideró despedida.",
    ],
    controvertidos: [
      "Duración real de la jornada de trabajo.",
      "Existencia de pagos en efectivo fuera de registro.",
      "Si la negativa de la empresa configuró una injuria suficiente (art. 242 LCT).",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Recibos de sueldo 2021-2025",
        ofrecidaPor: "B",
        contenido:
          "Recibos mensuales con jornada de 4 horas (8 a 12) y categoría vendedora. Todos firmados por la actora, sin reservas.",
      },
      {
        id: "D2",
        titulo: "Intercambio telegráfico",
        ofrecidaPor: "comun",
        contenido:
          "Telegrama de la actora del 2/10/2025 intimando por 48 horas la registración de jornada completa (8:30 a 17:30) y del salario real. Carta documento de la empresa del 6/10/2025: niega jornada completa y pagos fuera de registro.",
      },
      {
        id: "D3",
        titulo: "Capturas del grupo de WhatsApp 'Ventas Centro'",
        ofrecidaPor: "A",
        contenido:
          "Mensajes del encargado Sergio Ledesma, en distintos días de 2025: '17:45 Dani cerrá caja y mandame el parcial', '17:50 Dani dejá las persianas a medio bajar'. Certificadas por escribano.",
      },
      {
        id: "D4",
        titulo: "Intimación a exhibir registros",
        ofrecidaPor: "A",
        contenido:
          "Requerida judicialmente la exhibición del registro de ingresos por huella, la empresa informó que 'el sistema no conserva registros anteriores a 2025' y no acompañó los de 2025.",
      },
    ],
    testigos: [
      {
        id: "villalba",
        nombre: "Marcos Villalba",
        edad: 34,
        ocupacion: "Repositor (ex empleado de la demandada)",
        ofrecidoPor: "A",
        relacion: "Excompañero de trabajo de la actora. Tiene un juicio laboral propio contra la demandada.",
        sabe: [
          "Trabajé en la sucursal Centro desde enero de 2022 hasta junio de 2024.",
          "Yo entraba a las 8:30 y Daniela ya estaba abriendo la caja.",
          "Me iba a las 17:30 y Daniela solía quedarse hasta el cierre.",
          "Vi al encargado Ledesma darle sobres a Daniela a fin de mes, dos o tres veces, en el depósito.",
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
          "Vio los sobres a unos ocho metros, desde la góndola, sin ver su contenido.",
          "Lo de los pagos 'en mano' lo sabe por comentarios de otros.",
        ],
      },
      {
        id: "ledesma",
        nombre: "Sergio Ledesma",
        edad: 46,
        ocupacion: "Encargado de la sucursal Centro",
        ofrecidoPor: "B",
        relacion: "Empleado actual de la demandada; fue superior directo de la actora.",
        sabe: [
          "Según el cronograma, Daniela trabajaba de 8 a 12.",
          "Algunos días Daniela se quedaba a la tarde 'por voluntad propia', para sumar comisiones.",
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
    normas: ["LCT-9", "LCT-23", "LCT-55", "LCT-57", "LCT-242", "LCT-246", "LCT-245", "LCT-232", "LCT-233", "CPCCN-386"],
    origen: "curado",
  },
  {
    id: "soria-farmacias",
    fuero: "laboral",
    caratula: "SORIA, MATÍAS EZEQUIEL c/ FARMACIAS DEL SOL S.R.L. s/ DESPIDO",
    titulo: "El faltante de caja",
    resumen:
      "Un cajero con seis años de antigüedad y sin sanciones fue despedido por 'pérdida de confianza' tras un arqueo con faltante. La clave del sistema era compartida y el gerente retiraba efectivo para proveedores.",
    dificultad: 2,
    duracionMin: 25,
    habilidades: ["contra", "teoria", "fundamentacion"],
    partes: {
      A: {
        nombre: "Matías Ezequiel Soria",
        rol: "Parte actora (trabajador)",
        pretension: "Indemnizaciones por despido sin causa (arts. 232, 233 y 245 LCT).",
        teoria:
          "No hay prueba de que Soria se haya llevado dinero. La causa comunicada es genérica, la caja y la clave eran compartidas, y una sanción máxima a un empleado sin antecedentes es desproporcionada.",
        claves: [
          "La carta de despido es vaga: art. 243 LCT exige claridad e impide cambiar la causa después.",
          "El acta de arqueo no tiene la firma de Soria y no se le pidió descargo.",
          "La clave 'caja1' la usaban dos personas: nadie puede atribuir el faltante.",
          "Legajo limpio en seis años: proporcionalidad de la sanción (art. 242 LCT).",
        ],
      },
      B: {
        nombre: "Farmacias del Sol S.R.L.",
        rol: "Parte demandada (empleadora)",
        pretension: "Rechazo de la demanda: el despido tuvo justa causa.",
        teoria:
          "El cajero tiene un deber de custodia del dinero. Un faltante de $380.000 en su turno de cierre es un hecho objetivo que destruye la confianza, sin necesidad de probar un delito.",
        claves: [
          "Soria cerró la caja ese día: la custodia final era suya.",
          "La pérdida de confianza se apoya en hechos objetivos, no en una sospecha penal.",
          "Ríos es amiga del actor y también usaba la clave: tiene interés en desviar.",
        ],
      },
    },
    hechos: [
      "Soria ingresó el 3 de junio de 2019 como cajero.",
      "El 14 de agosto de 2025 un arqueo detectó un faltante de $380.000.",
      "El 18 de agosto de 2025 la empresa lo despidió invocando justa causa.",
      "Soria no tenía sanciones disciplinarias previas.",
    ],
    controvertidos: [
      "Si el faltante es atribuible a Soria.",
      "Si la causa comunicada cumple el art. 243 LCT.",
      "Si el despido fue proporcional (art. 242 LCT).",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Carta documento de despido",
        ofrecidaPor: "comun",
        contenido:
          "'Atento graves irregularidades en el manejo de caja que hacen perder la confianza depositada en usted, queda despedido con justa causa.' No menciona fecha, monto ni hecho concreto.",
      },
      {
        id: "D2",
        titulo: "Acta de arqueo del 14/08/2025",
        ofrecidaPor: "B",
        contenido:
          "Faltante de $380.000 en la caja 1. Firmada por el gerente Julio Paz y una testigo administrativa. No tiene la firma de Soria.",
      },
      {
        id: "D3",
        titulo: "Legajo personal",
        ofrecidaPor: "A",
        contenido: "Sin sanciones en seis años. Dos notas de felicitación por atención al público (2021 y 2023).",
      },
      {
        id: "D4",
        titulo: "Informe del sistema de caja",
        ofrecidaPor: "A",
        contenido:
          "El usuario 'caja1' registra operaciones de dos terminales distintas en el turno tarde del 14/08. No hay usuarios individuales.",
      },
    ],
    testigos: [
      {
        id: "rios",
        nombre: "Natalia Ríos",
        edad: 29,
        ocupacion: "Cajera de la farmacia",
        femenina: true,
        ofrecidoPor: "A",
        relacion: "Compañera de turno del actor; tienen una relación de amistad.",
        sabe: [
          "Matías y yo usábamos la misma clave, 'caja1'.",
          "El gerente a veces retiraba efectivo de la caja para pagar a proveedores, y no siempre dejaba vale.",
          "El 14 de agosto trabajé en la caja hasta las 18; después me fui a la sucursal Norte a cubrir a una compañera.",
          "Matías nunca tuvo problemas con la caja.",
        ],
        noSabe: [
          "Qué pasó en la caja después de las 18 del 14 de agosto.",
          "Si ese día el gerente retiró dinero.",
        ],
        actitud: "Nerviosa pero sincera. Si la acusan de mentir, se ofende.",
        debilidades: [
          "Es amiga del actor.",
          "Usaba la misma clave: el faltante también podría atribuírsele.",
          "No estuvo en el cierre del 14 de agosto.",
        ],
      },
      {
        id: "paz",
        nombre: "Julio Paz",
        edad: 51,
        ocupacion: "Gerente de la farmacia",
        ofrecidoPor: "B",
        relacion: "Superior jerárquico del actor; empleado de la demandada.",
        sabe: [
          "Hice el arqueo del 14 de agosto a las 21 y detecté el faltante.",
          "Matías cerró la caja ese día.",
          "Las cámaras de la zona de cajas no funcionaban desde julio.",
          "Alguna vez retiré efectivo para proveedores, siempre con vale.",
        ],
        noSabe: [
          "Dónde están los vales de los retiros de agosto.",
          "Por qué el acta no tiene la firma de Soria.",
        ],
        actitud: "Seguro y algo soberbio. Se incomoda cuando le preguntan por sus propios retiros de efectivo.",
        debilidades: [
          "Él mismo retiraba efectivo de esa caja.",
          "El acta no tiene la firma del actor y no se le pidió descargo.",
          "No hizo denuncia penal ni sumario interno.",
        ],
      },
    ],
    normas: ["LCT-242", "LCT-243", "LCT-245", "LCT-232", "LCT-233", "LCT-63", "CPCCN-377"],
    origen: "curado",
  },

  /* ===================== CIVIL ===================== */
  {
    id: "medina-ramos",
    fuero: "civil",
    caratula: "MEDINA, JULIETA c/ RAMOS, OSCAR Y OTRO s/ DAÑOS Y PERJUICIOS (ACC. TRÁN. C/ LES. O MUERTE)",
    titulo: "La moto que venía por la derecha",
    resumen:
      "Una repartidora en moto chocó con un auto en una esquina sin semáforo. Ella tenía prioridad de paso; la pericia estima que iba por encima del límite urbano. Se discute la responsabilidad y el lucro cesante.",
    dificultad: 2,
    duracionMin: 25,
    habilidades: ["contra", "fundamentacion", "teoria"],
    partes: {
      A: {
        nombre: "Julieta Medina",
        rol: "Parte actora (damnificada)",
        pretension:
          "Indemnización por incapacidad, gastos médicos, lucro cesante (45 días sin trabajar) y daño moral, contra el conductor y dueño del auto y su aseguradora.",
        teoria:
          "Medina venía por la derecha: tenía prioridad absoluta (art. 41 Ley 24.449). El auto es una cosa riesgosa y su dueño responde objetivamente (arts. 1757 y 1769 CCyCN); la defensa debe probar una causa ajena y no lo hace.",
        claves: [
          "Prioridad de paso del que viene por la derecha: absoluta (art. 41 Ley 24.449).",
          "Responsabilidad objetiva: la carga de probar la eximente es de la demandada (arts. 1722 y 1734 CCyCN).",
          "Federico Ramos es hijo del demandado e iba distraído con el estéreo.",
          "Los ingresos de la app acreditan el lucro cesante.",
        ],
      },
      B: {
        nombre: "Oscar Ramos y La Previsora Seguros S.A.",
        rol: "Parte demandada (conductor y aseguradora)",
        pretension: "Rechazo de la demanda o, en subsidio, reducción por culpa de la víctima.",
        teoria:
          "La moto circulaba a 45-55 km/h en una calle de 40 y el auto ya había ganado la encrucijada, como prueba el impacto en su lateral. El hecho de la víctima limita o excluye la responsabilidad (art. 1729 CCyCN).",
        claves: [
          "Pericia: velocidad de la moto por encima del límite urbano (arts. 50 y 51 Ley 24.449).",
          "Impacto en el lateral delantero derecho: el auto ya estaba cruzando.",
          "Lucero estaba mirando el celular y levantó la vista por la frenada.",
          "El lucro cesante de ingresos informales exige prueba concreta (art. 1744 CCyCN).",
        ],
      },
    },
    hechos: [
      "El 12 de marzo de 2025, cerca de las 19:40, chocaron una moto conducida por Medina y un auto conducido por Oscar Ramos, su propietario.",
      "La esquina de calle Las Heras y calle Junín no tiene semáforo.",
      "La moto circulaba por la derecha del auto.",
      "Medina sufrió una fractura de radio distal y fue operada.",
    ],
    controvertidos: [
      "Velocidad de la moto y su incidencia causal.",
      "Si el auto ya había trasvasado la encrucijada.",
      "Existencia y cuantía del lucro cesante.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Acta policial y croquis",
        ofrecidaPor: "comun",
        contenido:
          "Punto de impacto: lateral delantero derecho del auto, cuando ya había avanzado sobre la mitad de la calzada. Calzada seca, buena visibilidad, alumbrado encendido.",
      },
      {
        id: "D2",
        titulo: "Historia clínica",
        ofrecidaPor: "A",
        contenido:
          "Fractura de radio distal derecho. Cirugía con placa. 45 días de reposo laboral. Pronóstico de incapacidad parcial a determinar por pericia médica.",
      },
      {
        id: "D3",
        titulo: "Pericia mecánica",
        ofrecidaPor: "comun",
        contenido:
          "Velocidad estimada de la moto al impacto: entre 45 y 55 km/h. Velocidad del auto: entre 15 y 25 km/h. Las luces de la moto funcionaban.",
      },
      {
        id: "D4",
        titulo: "Informe de la aplicación de reparto",
        ofrecidaPor: "A",
        contenido: "Ingresos de Medina en los seis meses previos: promedio mensual de $900.000.",
      },
    ],
    testigos: [
      {
        id: "lucero",
        nombre: "Ana Lucero",
        edad: 58,
        ocupacion: "Comerciante",
        femenina: true,
        ofrecidoPor: "A",
        relacion: "Vecina de la esquina. Conoce de vista a la actora porque le hace entregas al barrio.",
        sabe: [
          "Estaba en la vereda de mi negocio, sobre calle Las Heras.",
          "Escuché una frenada y el golpe.",
          "Vi que el auto no se detuvo antes de la esquina.",
          "La moto tenía la luz encendida.",
        ],
        noSabe: [
          "A qué velocidad iba la moto.",
          "Qué hacía el conductor del auto dentro del vehículo.",
        ],
        actitud: "Espontánea y conversadora; tiende a dar opiniones si la dejan.",
        debilidades: [
          "Estaba mirando el celular y levantó la vista por la frenada.",
          "Conoce a la actora.",
          "En la denuncia dijo 'creo que el auto venía rápido', pero la pericia lo ubica a 15-25 km/h.",
        ],
        declaracionPrevia: "Creo que el auto venía rápido y no frenó; la chica no tuvo tiempo de nada.",
      },
      {
        id: "framos",
        nombre: "Federico Ramos",
        edad: 22,
        ocupacion: "Estudiante",
        ofrecidoPor: "B",
        relacion: "Hijo del demandado. Iba como acompañante en el auto.",
        sabe: [
          "Veníamos despacio, a unos 20 km/h.",
          "La moto 'apareció de golpe' por la derecha, muy rápido.",
          "Mi papá frenó apenas la vio.",
        ],
        noSabe: [
          "A qué distancia estaba la moto cuando el auto entró a la esquina.",
          "Si la moto tenía las luces encendidas.",
        ],
        actitud: "Leal a su padre, ensayado. Si lo confrontan con detalles, se contradice.",
        debilidades: [
          "Es hijo del demandado.",
          "Iba eligiendo música en el estéreo del auto en el momento previo.",
          "Admite que no la vieron antes de entrar a la esquina.",
        ],
      },
    ],
    normas: ["CCyCN-1757", "CCyCN-1758", "CCyCN-1769", "CCyCN-1722", "CCyCN-1729", "CCyCN-1726", "CCyCN-1734", "CCyCN-1737", "CCyCN-1738", "CCyCN-1744", "CCyCN-1746", "LT-41", "LT-50", "LT-51", "LT-39", "CPCCN-386"],
    origen: "curado",
  },
  {
    id: "ruiz-supermercado",
    fuero: "civil",
    caratula: "RUIZ, MARTA ELENA c/ SUPERMERCADOS LA ESTRELLA S.A. s/ DAÑOS Y PERJUICIOS",
    titulo: "El charco del pasillo siete",
    resumen:
      "Una clienta de 67 años resbaló con detergente derramado en un supermercado y se fracturó la cadera. La empresa dice que había cartel y que ella miraba el celular. La grabación del pasillo se 'sobrescribió'.",
    dificultad: 1,
    duracionMin: 20,
    habilidades: ["directo", "fundamentacion", "persuasion"],
    partes: {
      A: {
        nombre: "Marta Elena Ruiz",
        rol: "Parte actora (consumidora)",
        pretension: "Indemnización por incapacidad, gastos y daño moral, más daño punitivo (art. 52 bis Ley 24.240).",
        teoria:
          "El supermercado incumplió la obligación de seguridad (art. 42 CN y art. 5 Ley 24.240): dejó un charco más de una hora sin limpiar ni señalizar, y luego perdió la grabación que debía aportar (art. 53).",
        claves: [
          "Obligación de seguridad en la relación de consumo (art. 42 CN, art. 5 Ley 24.240).",
          "La última limpieza registrada fue a las 10:00 y la caída a las 11:20.",
          "El video 'sobrescrito' juega contra el proveedor (art. 53 Ley 24.240).",
          "Las huellas de carro en el charco indican que llevaba tiempo en el piso.",
        ],
      },
      B: {
        nombre: "Supermercados La Estrella S.A.",
        rol: "Parte demandada (proveedora)",
        pretension: "Rechazo de la demanda o reducción por el hecho de la víctima; rechazo del daño punitivo.",
        teoria:
          "El repositor señalizó el derrame apenas lo vio. La actora caminaba mirando el celular: su propia conducta causó la caída (art. 1729 CCyCN). No hubo menosprecio grave que justifique daño punitivo.",
        claves: [
          "Hecho del damnificado: la atención de la actora (art. 1729 CCyCN).",
          "La foto del hijo muestra un cartel amarillo en el pasillo.",
          "Moyano dijo antes que 'había un cartel más adelante'.",
          "El daño punitivo es excepcional y exige una conducta grave.",
        ],
      },
    },
    hechos: [
      "El 5 de junio de 2025 Marta Ruiz compraba en la sucursal Centro de Supermercados La Estrella.",
      "A las 11:20 cayó en el pasillo 7, donde había detergente derramado.",
      "Fue trasladada al hospital: fractura de cadera, cirugía y rehabilitación.",
    ],
    controvertidos: [
      "Si había señalización visible del derrame.",
      "Cuánto tiempo estuvo el líquido en el piso.",
      "Si la actora contribuyó a su caída.",
      "Procedencia del daño punitivo.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Planilla de limpieza del 5/06/2025",
        ofrecidaPor: "A",
        contenido: "Pasillo 7: última limpieza registrada a las 10:00. No hay anotación del derrame.",
      },
      {
        id: "D2",
        titulo: "Informe sobre la cámara del pasillo 7",
        ofrecidaPor: "comun",
        contenido:
          "Intimada a aportar la grabación, la empresa informó que el sistema 'sobrescribe cada 72 horas' y que no se resguardó, aunque recibió el reclamo de la actora al día siguiente.",
      },
      {
        id: "D3",
        titulo: "Foto tomada por el hijo de la actora",
        ofrecidaPor: "B",
        contenido:
          "Tomada unos diez minutos después de la caída. Se ve un cartel amarillo de 'piso mojado' plegado, apoyado contra una góndola al final del pasillo, a unos seis metros del charco.",
      },
      {
        id: "D4",
        titulo: "Historia clínica",
        ofrecidaPor: "A",
        contenido: "Fractura de cuello de fémur izquierdo. Prótesis parcial. Rehabilitación de cuatro meses.",
      },
    ],
    testigos: [
      {
        id: "moyano",
        nombre: "Graciela Moyano",
        edad: 52,
        ocupacion: "Docente",
        femenina: true,
        ofrecidoPor: "A",
        relacion: "Otra clienta del supermercado. No conocía a la actora.",
        sabe: [
          "Estaba en el mismo pasillo, a unos diez metros.",
          "Vi a la señora resbalar y caer de costado.",
          "El charco era grande, con marcas de rueditas de carro.",
          "Cerca del charco no había ningún cartel.",
        ],
        noSabe: [
          "Si la señora miraba el celular al caer.",
          "Cuándo se derramó el líquido.",
        ],
        actitud: "Prolija y precisa; se pone incómoda si le leen su declaración anterior.",
        debilidades: [
          "Estaba a unos diez metros.",
          "En su declaración ante la empresa dijo: 'creo que había un cartel más adelante'.",
          "No recuerda qué hacía la actora con las manos.",
        ],
        declaracionPrevia: "Creo que había un cartel más adelante, pero cerca del charco no vi nada.",
      },
      {
        id: "ferreyra",
        nombre: "Lucas Ferreyra",
        edad: 24,
        ocupacion: "Repositor",
        ofrecidoPor: "B",
        relacion: "Empleado actual de la demandada.",
        sabe: [
          "Vi el derrame a las 11:10 y fui a buscar el cartel.",
          "Puse el cartel en el pasillo antes de ir a buscar el secador.",
          "Cuando volví con el secador, la señora ya estaba en el piso.",
          "Vi que la señora tenía el celular en la mano después de la caída.",
        ],
        noSabe: [
          "Cuándo se derramó el detergente.",
          "Por qué el derrame no figura en la planilla.",
        ],
        actitud: "Joven, nervioso, quiere quedar bien con la empresa.",
        debilidades: [
          "Depende laboralmente de la demandada.",
          "La foto muestra el cartel plegado y lejos del charco.",
          "En diez minutos no secó el piso ni pidió que se desviara a los clientes.",
          "Vio el celular después de la caída, no antes.",
        ],
      },
    ],
    normas: ["CN-42", "LDC-5", "LDC-40", "LDC-52bis", "LDC-53", "LDC-3", "CCyCN-1094", "CCyCN-1729", "CCyCN-1737", "CCyCN-1738", "CCyCN-1741", "CCyCN-1746"],
    origen: "curado",
  },

  /* ===================== PENAL ===================== */
  {
    id: "acosta-robo",
    fuero: "penal",
    caratula: "LEGAJO N.º 1482/2025 — ACOSTA, BRIAN NAHUEL s/ ROBO",
    titulo: "Una cara en la oscuridad",
    resumen:
      "Le arrebataron el celular a una mujer en una parada de colectivo, de noche y sin luz. Tres semanas después reconoció al imputado en una rueda. No se encontró el celular. Todo depende de la identificación.",
    dificultad: 2,
    duracionMin: 30,
    habilidades: ["contra", "teoria", "objeciones"],
    partes: {
      A: {
        nombre: "Ministerio Público Fiscal",
        rol: "Fiscalía",
        pretension: "Condena de Brian Nahuel Acosta como autor de robo (art. 164 CP).",
        teoria:
          "La víctima vio a su agresor de frente, lo describió y lo reconoció sin dudar. Acosta fue aprehendido cuarenta minutos después a dos cuadras, con la ropa descripta.",
        claves: [
          "La víctima reconoció a Acosta con seguridad en la rueda.",
          "Proximidad temporal y espacial de la aprehensión.",
          "La coartada de Peralta no cubre la hora del hecho.",
        ],
      },
      B: {
        nombre: "Brian Nahuel Acosta",
        rol: "Defensa",
        pretension: "Absolución.",
        teoria:
          "Es un error de identificación: cinco segundos, sin luz y con miedo. La víctima primero dijo que no le vio la cara; la rueda fue sugestiva y no hay celular. La duda favorece al imputado.",
        claves: [
          "Luminaria fuera de servicio desde marzo (informe municipal).",
          "Primera declaración: 'no le vi bien la cara, campera oscura'.",
          "En la rueda, los otros tres tenían entre 35 y 50 años; Acosta tiene 19.",
          "La 'campera roja' salió de un kiosquero que nunca declaró.",
          "In dubio pro reo (art. 3 CPPN) y presunción de inocencia (art. 8.2 CADH).",
        ],
      },
    },
    hechos: [
      "El 18 de abril de 2025, cerca de las 22:30, un hombre empujó a Lucía Benítez en una parada de colectivo y le sustrajo el celular.",
      "A las 23:10 la policía aprehendió a Brian Acosta a dos cuadras del lugar.",
      "Acosta no tenía el celular.",
      "El 9 de mayo de 2025 Benítez reconoció a Acosta en una rueda de personas.",
    ],
    controvertidos: [
      "Identidad del autor.",
      "Condiciones de percepción de la víctima.",
      "Regularidad del reconocimiento en rueda.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Acta de aprehensión",
        ofrecidaPor: "A",
        contenido:
          "Aprehendido a las 23:10 por coincidir con la descripción radial ('joven, campera roja'). Se le secuestran $15.000 en efectivo. No se encuentra ningún celular.",
      },
      {
        id: "D2",
        titulo: "Informe municipal de alumbrado",
        ofrecidaPor: "B",
        contenido: "La luminaria de la parada estaba fuera de servicio desde el 2 de marzo de 2025.",
      },
      {
        id: "D3",
        titulo: "Acta de reconocimiento en rueda",
        ofrecidaPor: "A",
        contenido:
          "Rueda de cuatro personas. Acosta tiene 19 años; los otros tres integrantes, entre 35 y 50. La víctima señaló a Acosta: 'es él, estoy segura'.",
      },
      {
        id: "D4",
        titulo: "Primera declaración de la víctima (comisaría, 18/04/2025)",
        ofrecidaPor: "B",
        contenido: "'Era un chico alto, con capucha. No le vi bien la cara. Tenía una campera oscura. Fue todo muy rápido.'",
      },
    ],
    testigos: [
      {
        id: "benitez",
        nombre: "Lucía Benítez",
        edad: 41,
        ocupacion: "Enfermera",
        femenina: true,
        ofrecidoPor: "A",
        relacion: "Víctima del hecho.",
        sabe: [
          "Esperaba el colectivo después de mi turno en el hospital.",
          "Un joven se me acercó de frente, me empujó y me sacó el celular de la mano.",
          "El joven corrió hacia la plaza.",
          "En la rueda reconocí a Acosta y estoy convencida de que fue él.",
          "Todo duró unos segundos.",
        ],
        noSabe: [
          "Quién dio la descripción de la campera roja.",
          "Qué pasó con su celular.",
        ],
        actitud: "Firme y angustiada. Si le marcan contradicciones, insiste en que 'esa cara no se olvida'.",
        debilidades: [
          "La parada estaba a oscuras.",
          "En su primera declaración dijo que no le vio bien la cara y habló de campera oscura, no roja.",
          "El hecho duró unos cinco segundos y estaba asustada.",
          "En la rueda, Acosta era el único joven.",
        ],
        declaracionPrevia: "Era un chico alto, con capucha. No le vi bien la cara. Tenía una campera oscura.",
      },
      {
        id: "funes",
        nombre: "Cabo Diego Funes",
        edad: 31,
        ocupacion: "Policía",
        ofrecidoPor: "A",
        relacion: "Funcionario que realizó la aprehensión.",
        sabe: [
          "Recibí por radio la descripción: joven, campera roja.",
          "Vi a Acosta caminando rápido a dos cuadras de la parada, con campera roja.",
          "Lo aprehendí a las 23:10; tenía $15.000 y no tenía celular.",
        ],
        noSabe: [
          "Quién aportó la descripción radial; creo que fue un kiosquero.",
          "Si se revisaron cámaras de la zona.",
          "Si se buscó el celular en el trayecto.",
        ],
        actitud: "Profesional, formal, responde lo justo.",
        debilidades: [
          "La descripción no la tomó él; el informante no declaró.",
          "No hizo búsqueda del celular ni pidió cámaras.",
          "Acosta 'caminaba rápido', no corría.",
        ],
      },
      {
        id: "peralta",
        nombre: "Gonzalo Peralta",
        edad: 20,
        ocupacion: "Ayudante de albañil",
        ofrecidoPor: "B",
        relacion: "Amigo del imputado.",
        sabe: [
          "Esa noche estuvimos en un cumpleaños a ocho cuadras de la parada.",
          "Brian se fue del cumpleaños tarde, después de las diez y media.",
          "Hay fotos del cumpleaños con Brian, una de las 22:12.",
        ],
        noSabe: [
          "La hora exacta en que Brian se fue.",
          "Qué hizo Brian después de irse.",
        ],
        actitud: "Leal, informal, se traba con las horas.",
        debilidades: [
          "Es amigo del imputado.",
          "Había tomado alcohol.",
          "La última foto con Brian es de las 22:12, antes del hecho.",
        ],
      },
    ],
    normas: ["CP-164", "CN-18", "CADH-82", "CPPN-3"],
    origen: "curado",
  },
  {
    id: "carrizo-lesiones",
    fuero: "penal",
    caratula: "LEGAJO N.º 2207/2025 — CARRIZO, ROBERTO s/ LESIONES GRAVES",
    titulo: "La botella en la vereda",
    resumen:
      "A la salida de un bar, Carrizo le fracturó la mandíbula a Paz de un golpe. La defensa sostiene que Paz lo atacó con una botella. Un video parcial y una moza que vio el comienzo son la clave.",
    dificultad: 3,
    duracionMin: 30,
    habilidades: ["teoria", "fundamentacion", "persuasion"],
    partes: {
      A: {
        nombre: "Ministerio Público Fiscal",
        rol: "Fiscalía",
        pretension: "Condena de Roberto Carrizo por lesiones graves (art. 90 CP).",
        teoria:
          "Carrizo provocó el conflicto empujando a la novia de Paz y luego le pegó con una violencia que lo dejó más de un mes sin poder trabajar. No hubo una agresión que justificara ese golpe.",
        claves: [
          "Incapacidad laboral de 45 días: encuadre en el art. 90 CP.",
          "Provocación previa: Carrizo empujó a la novia de Paz (requisito c del art. 34 inc. 6).",
          "No se probó que Paz blandiera la botella como arma.",
          "Sosa trabaja en el bar donde Carrizo es cliente habitual y deja buenas propinas: indagá ese vínculo.",
        ],
      },
      B: {
        nombre: "Roberto Carrizo",
        rol: "Defensa",
        pretension: "Absolución por legítima defensa (art. 34 inc. 6 CP).",
        teoria:
          "Paz salió del bar con una botella gritando que lo iba a matar. Carrizo retrocedió y lo frenó con un solo golpe de puño: agresión ilegítima, medio racional y sin provocación suficiente.",
        claves: [
          "Video: Paz avanza rápido con un objeto en la mano; Carrizo retrocede.",
          "Corte en el antebrazo de Carrizo compatible con vidrio.",
          "Un solo golpe de puño frente a una botella: medio racional.",
          "Un empujón previo no es provocación 'suficiente'.",
        ],
      },
    },
    hechos: [
      "El 2 de febrero de 2025, cerca de las 3:00, Carrizo golpeó con el puño a Esteban Paz en la vereda del bar El Farol.",
      "Paz cayó y sufrió una fractura de mandíbula.",
      "El informe forense determinó 45 días de incapacidad laboral.",
    ],
    controvertidos: [
      "Quién inició la agresión.",
      "Si Paz usaba la botella como arma.",
      "Si hubo provocación suficiente por parte de Carrizo.",
      "Racionalidad del medio empleado.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Informe médico forense",
        ofrecidaPor: "comun",
        contenido:
          "Paz: fractura de mandíbula, 45 días de incapacidad laboral. Carrizo: corte superficial en el antebrazo izquierdo, compatible con vidrio.",
      },
      {
        id: "D2",
        titulo: "Video de la cámara del bar",
        ofrecidaPor: "B",
        contenido:
          "Doce segundos, sin audio, ángulo parcial. Paz se acerca rápido con un objeto en la mano derecha (no se distingue qué es). Carrizo retrocede dos pasos y golpea. Paz cae.",
      },
      {
        id: "D3",
        titulo: "Acta de secuestro",
        ofrecidaPor: "A",
        contenido: "Botella de vidrio rota en la vereda. No se realizó pericia de huellas.",
      },
      {
        id: "D4",
        titulo: "Declaración previa de Paz",
        ofrecidaPor: "B",
        contenido: "'Salí a reclamarle porque había empujado a mi novia adentro del bar. Tenía la botella porque estaba tomando.'",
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
          "Adentro del bar, Carrizo empujó a mi novia al pasar.",
          "Salí a la vereda a reclamarle.",
          "Tenía una botella de cerveza en la mano porque estaba tomando.",
          "Carrizo me pegó una piña y me desperté en el hospital.",
        ],
        noSabe: [
          "Cómo se rompió la botella.",
          "Cómo se cortó Carrizo el brazo.",
        ],
        actitud: "Enojado; minimiza su propia conducta. Si lo presionan con el video, se pone agresivo.",
        debilidades: [
          "Había tomado varias cervezas.",
          "Admite que estaba enojado.",
          "El video lo muestra acercándose rápido con algo en la mano.",
          "Dice que solo fue 'a hablar'.",
        ],
        declaracionPrevia: "Salí a reclamarle porque había empujado a mi novia adentro del bar. Tenía la botella porque estaba tomando.",
      },
      {
        id: "sosa",
        nombre: "Camila Sosa",
        edad: 25,
        ocupacion: "Moza del bar El Farol",
        femenina: true,
        ofrecidoPor: "B",
        relacion: "Trabajadora del bar; Carrizo es cliente habitual.",
        sabe: [
          "Estaba en la puerta del bar.",
          "Vi a Paz agarrar una botella de una mesa y salir gritando 'te voy a matar'.",
          "Vi a Carrizo retroceder y pegarle una sola piña.",
        ],
        noSabe: [
          "Qué pasó adentro entre Carrizo y la novia de Paz.",
          "Si Paz levantó la botella para golpear.",
        ],
        actitud: "Tranquila y clara, algo protectora con Carrizo.",
        debilidades: [
          "Carrizo es cliente habitual y deja buenas propinas.",
          "No vio el empujón previo dentro del bar.",
          "No puede afirmar que Paz levantara la botella.",
        ],
      },
    ],
    normas: ["CP-90", "CP-89", "CP-34inc6", "CP-35", "CN-18", "CPPN-3"],
    origen: "curado",
  },
  {
    id: "romero-ruta12",
    fuero: "penal",
    codigoProcesal: "CPPF",
    jurisdiccion: "Justicia Federal · Paraná",
    caratula: "LEGAJO FPA N.º 214/2026 — ROMERO, MATÍAS EZEQUIEL s/ INFRACCIÓN LEY 23.737",
    titulo: "La mochila del asiento de atrás",
    resumen:
      "En un control de Gendarmería a la salida de Paraná apareció una mochila con casi tres kilos de marihuana detrás del asiento del conductor. Romero, chofer de remís, dice que la dejó un pasajero. Una de las primeras causas del sistema acusatorio federal en Entre Ríos.",
    dificultad: 3,
    duracionMin: 30,
    habilidades: ["contra", "objeciones", "fundamentacion"],
    partes: {
      A: {
        nombre: "Ministerio Público Fiscal",
        rol: "Fiscalía",
        pretension: "Condena de Matías Ezequiel Romero como autor de transporte de estupefacientes (art. 5 inc. c Ley 23.737).",
        teoria:
          "Romero llevaba casi tres kilos de marihuana al alcance de la mano y salía de la ciudad. El viaje con el supuesto pasajero había terminado veinte minutos antes, no avisó a la remisería de ningún objeto olvidado y se puso muy nervioso en el control. Sabía lo que transportaba.",
        claves: [
          "La mochila estaba detrás del asiento del conductor, no en el baúl.",
          "El viaje desde la terminal terminó a las 21:20; a las 21:40 Romero salía por la ruta con la mochila.",
          "El reglamento de la remisería obliga a avisar en el momento de cualquier objeto olvidado: Romero no avisó.",
          "Las actas no reemplazan a la testigo: la sargento tiene que contar el procedimiento en la audiencia (art. 289 CPPF).",
        ],
      },
      B: {
        nombre: "Matías Ezequiel Romero",
        rol: "Defensa",
        pretension: "Absolución.",
        teoria:
          "Romero es chofer de remís y la mochila era de un pasajero que levantó en la terminal. No sabía qué había adentro: nadie buscó huellas, el nerviosismo no prueba nada y el procedimiento falló. Se abrió la mochila antes de que llegara el testigo y el precinto del acta no es el que recibió el laboratorio.",
        claves: [
          "El registro de la remisería confirma un viaje desde la terminal minutos antes del control.",
          "No se buscaron huellas en la mochila ni en los paquetes.",
          "El hallazgo figura a las 21:48 y el testigo de actuación fue convocado a las 21:55.",
          "Precinto 00451 en el acta, 00415 en el laboratorio: la cadena de custodia tiene un hueco (art. 157 CPPF).",
          "El nerviosismo no es una circunstancia objetiva que habilite una requisa sin orden (art. 138 CPPF).",
          "En la duda, se está a lo más favorable al imputado (art. 11 CPPF).",
        ],
      },
    },
    hechos: [
      "El jueves 3 de diciembre de 2026, a las 21:05, Matías Romero, chofer de la Remisería Costanera, tomó un viaje desde la Terminal de Ómnibus de Paraná.",
      "El sistema de la remisería registra ese viaje como finalizado a las 21:20.",
      "A las 21:40, en un control de Gendarmería sobre la Ruta Nacional 12, a la salida de Paraná, se encontró detrás del asiento del conductor una mochila con tres paquetes de marihuana compactada (2.870 g).",
      "En el lugar, Romero dijo que la mochila era de un pasajero.",
      "Romero vive en Crespo, sobre la misma ruta.",
    ],
    controvertidos: [
      "Si Romero sabía qué había en la mochila.",
      "De quién era la mochila.",
      "La regularidad de la requisa y de la cadena de custodia.",
    ],
    prueba: [
      {
        id: "D1",
        titulo: "Acta de procedimiento y secuestro (Gendarmería Nacional)",
        ofrecidaPor: "A",
        contenido:
          "Control vehicular sobre Ruta Nacional 12, acceso a Paraná, 21:40. El conductor se muestra nervioso. A las 21:48 se constata detrás del asiento del conductor una mochila negra con tres paquetes rectangulares; narcotest positivo para marihuana. Testigo de actuación convocado a las 21:55. Se secuestran la mochila, los paquetes y dos teléfonos celulares. Precinto N.º 00451.",
      },
      {
        id: "D2",
        titulo: "Informe pericial químico",
        ofrecidaPor: "A",
        contenido:
          "Marihuana compactada, 2.870 g, con presencia de THC. Elementos recibidos con precinto N.º 00415. No se solicitó ni se realizó peritaje de huellas.",
      },
      {
        id: "D3",
        titulo: "Registro de viajes de la Remisería Costanera",
        ofrecidaPor: "B",
        contenido:
          "Móvil 14 (Romero). Viaje pedido por teléfono a las 21:05, desde la Terminal de Ómnibus. Pasajero: «Fabián». Estado: finalizado a las 21:20. El teléfono del pasajero figura apagado desde esa noche.",
      },
      {
        id: "D4",
        titulo: "Reglamento interno de la remisería (art. 12)",
        ofrecidaPor: "A",
        contenido: "«El chofer debe informar a la base, en el momento, todo objeto olvidado por un pasajero y entregarlo al terminar el turno.»",
      },
    ],
    testigos: [
      {
        id: "godoy",
        nombre: "Sargento Natalia Godoy",
        edad: 34,
        ocupacion: "Gendarme",
        femenina: true,
        ofrecidoPor: "A",
        relacion: "Jefa del control vehicular; hizo la requisa.",
        sabe: [
          "Controlábamos documentación sobre la Ruta 12, a la salida de Paraná; el auto de Romero llegó a las 21:40.",
          "El conductor estaba muy nervioso: le temblaban las manos y no me miraba.",
          "Le pregunté por la mochila de atrás y dijo que no era suya, que era de un pasajero.",
          "Abrí la mochila y había tres paquetes compactos; el narcotest dio positivo para marihuana.",
          "Romero tenía dos teléfonos celulares.",
        ],
        noSabe: [
          "Si antes había viajado un pasajero en el auto.",
          "Qué hay en los teléfonos: todavía no se peritaron.",
          "Cuánto tiempo estuvo la mochila en el auto.",
        ],
        actitud: "Segura y técnica. Si la apuran con los horarios del acta, se pone a la defensiva y dice que «el acta se completa después».",
        debilidades: [
          "Abrió la mochila antes de que llegara el testigo de actuación: el hallazgo figura a las 21:48 y el testigo fue convocado a las 21:55.",
          "Revisó la mochila por el nerviosismo del conductor; no había otra circunstancia previa.",
          "Romero dijo de entrada que la mochila era de un pasajero.",
          "No consultó a la remisería ni pidió el registro de viajes.",
        ],
        declaracionPrevia:
          "El conductor se mostró nervioso; consultado, manifestó que la mochila pertenecía a un pasajero. Se procedió a su apertura en presencia de testigo de actuación.",
      },
      {
        id: "quiroga",
        nombre: "Lic. Andrés Quiroga",
        edad: 45,
        ocupacion: "Perito químico",
        ofrecidoPor: "A",
        relacion: "Perito del laboratorio de Gendarmería; analizó la sustancia.",
        sabe: [
          "Recibí tres paquetes con 2.870 gramos de una sustancia vegetal compactada.",
          "El análisis confirmó que es marihuana, con presencia de THC.",
          "En mi experiencia, el compactado en ladrillos se usa para transportar cantidades destinadas a la venta.",
        ],
        noSabe: [
          "Quién tocó la mochila o los paquetes antes de que llegaran al laboratorio.",
          "Por qué el precinto del acta no coincide con el que recibió.",
        ],
        actitud: "Técnico y paciente; explica con detalle. Se incomoda cuando le preguntan por lo que no se hizo.",
        debilidades: [
          "Recibió los elementos con el precinto 00415; el acta de secuestro dice 00451.",
          "No se buscaron huellas en la mochila ni en los paquetes: nadie lo pidió.",
          "No sabe quién manipuló los elementos antes de que llegaran al laboratorio.",
        ],
      },
      {
        id: "sosa",
        nombre: "Carla Sosa",
        edad: 52,
        ocupacion: "Operadora de remisería",
        femenina: true,
        ofrecidoPor: "B",
        relacion: "Asigna los viajes de la Remisería Costanera; es la encargada de Romero.",
        sabe: [
          "A las 21:05 le asigné a Romero un viaje desde la terminal de ómnibus, para un pasajero que llamó por teléfono y dijo llamarse Fabián.",
          "Según el sistema, el viaje terminó a las 21:20.",
          "La remisería le da a cada chofer un teléfono para la aplicación; los choferes tienen además el suyo.",
          "Romero trabaja con nosotros hace cuatro años y nunca tuvo un problema.",
          "Romero vive en Crespo; los jueves termina el turno a las 21:30 y vuelve por la ruta.",
        ],
        noSabe: [
          "Qué llevaba el pasajero.",
          "Cómo era el pasajero: no lo vio.",
          "Dónde bajó exactamente el pasajero.",
        ],
        actitud: "Cordial y protectora con Romero. Ante preguntas cerradas sobre el reglamento, se incomoda.",
        debilidades: [
          "Romero no avisó a la base de ningún objeto olvidado, como exige el reglamento.",
          "El sistema registra lo que el chofer marca en la aplicación: ella no sabe dónde bajó el pasajero.",
          "El teléfono del pasajero está apagado desde esa noche y nadie más lo vio.",
          "Es la encargada de Romero y le tiene aprecio.",
        ],
      },
    ],
    normas: ["LE-5incc", "CPPF-3", "CPPF-11", "CPPF-138", "CPPF-157", "CPPF-289", "CPPF-297", "CN-18"],
    origen: "curado",
  },
];

export const FUEROS: Record<Fuero, { nombre: string; audiencia: string; partes: Record<"A" | "B", string> }> = {
  laboral: {
    nombre: "Laboral",
    audiencia: "Audiencia de vista de causa",
    partes: { A: "Parte actora", B: "Parte demandada" },
  },
  civil: {
    nombre: "Civil",
    audiencia: "Audiencia de vista de causa",
    partes: { A: "Parte actora", B: "Parte demandada" },
  },
  penal: {
    nombre: "Penal",
    audiencia: "Juicio oral",
    partes: { A: "Fiscalía", B: "Defensa" },
  },
};

export function buscarCaso(id: string, extra: Caso[] = []): Caso | undefined {
  return CASOS.find((c) => c.id === id) ?? extra.find((c) => c.id === id);
}
