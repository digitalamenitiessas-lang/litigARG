"use client";

import { ArrowLeft, Award, Send, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ConGlosario } from "@/components/glosario";
import { Acta, InsigniaCalidad, Pensando } from "@/components/sala/acta";
import { Estrado, rolDeActivo, type Activo } from "@/components/sala/estrado";
import { VentanaObjecion } from "@/components/sala/objecion";
import { Tablero, TableroCompacto, type Flotante } from "@/components/sala/tablero";
import { Logo } from "@/components/shell";
import { Boton, Sello, cx } from "@/components/ui";
import { casoRecomendado, rivalRecomendado } from "@/lib/adaptativo";
import { extraerCitas, formaPregunta, uid } from "@/lib/analisis";
import { V, mayuscula, segun } from "@/lib/edicion";
import { callar, hablar } from "@/lib/efectos";
import { useSonido } from "@/lib/hooks";
import { aplicarEfecto, entrada, nuevaSesion } from "@/lib/motor";
import { JUECES, RIVALES } from "@/lib/npcs";
import { MOTIVOS } from "@/lib/procedimiento";
import { useStore } from "@/lib/store";
import type { Calidad, Caso, EntradaActa, EstadoTestigo, MotivoObjecion, Sesion } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Caso del tutorial: corto, concreto y con una sola discusión.        */
/* ------------------------------------------------------------------ */

const CASO: Caso = {
  id: "tutorial",
  fuero: "civil",
  caratula: segun("TUTORIAL — PAZ, LUCÍA c/ ENVÍOS RÁPIDOS S.R.L. s/ DAÑOS", "TUTORIAL — ROMERO CONTRA ENVÍOS RÁPIDOS, S.A. DE C.V., POR DAÑOS"),
  titulo: "La bicicleta del patio",
  resumen: segun(
    "Una camioneta de reparto que maniobraba marcha atrás en el patio de la facultad aplastó la bicicleta de Lucía. Ella reclama el arreglo; la empresa dice que la bici estaba mal estacionada.",
    "Una camioneta de reparto que maniobraba marcha atrás en el patio de la facultad aplastó la bicicleta de Lucía. Ella reclama el arreglo; la empresa dice que la bicicleta estaba mal parqueada.",
  ),
  dificultad: 1,
  duracionMin: 5,
  habilidades: ["teoria", "directo", "contra", "objeciones"],
  partes: {
    A: { nombre: segun("Lucía Paz", "Lucía Romero"), rol: `Parte ${V.actora}`, pretension: "El pago del arreglo de la bicicleta.", teoria: "", claves: [] },
    B: {
      nombre: segun("Envíos Rápidos S.R.L.", "Envíos Rápidos, S.A. de C.V."),
      rol: "Parte demandada",
      pretension: segun("Rechazo de la demanda.", "Que se desestime la demanda."),
      teoria: "",
      claves: [],
    },
  },
  hechos: [],
  controvertidos: [],
  prueba: [],
  testigos: [
    {
      id: "ramon",
      nombre: "Ramón Díaz",
      edad: 52,
      ocupacion: "Guardia de seguridad de la facultad",
      ofrecidoPor: "A",
      relacion: "Testigo presencial.",
      sabe: [],
      noSabe: [],
      actitud: "Sereno.",
      debilidades: [],
    },
    {
      id: "tomas",
      nombre: "Tomás Herrera",
      edad: 31,
      ocupacion: segun("Chofer de Envíos Rápidos", "Motorista de Envíos Rápidos"),
      ofrecidoPor: "B",
      relacion: "Conducía la camioneta.",
      sabe: [],
      noSabe: [],
      actitud: "Nervioso.",
      debilidades: [],
    },
  ],
  normas: segun(["CCyCN-1757", "CCyCN-1758"], ["CC-2080", "CC-2073"]),
  origen: "curado",
};

const JUEZ = JUECES[0];
const RIVAL = RIVALES[0];
const RAMON = CASO.testigos[0];
const TOMAS = CASO.testigos[1];

interface Opcion {
  id: string;
  texto: string;
  calidad: Calidad;
  porque: string;
}

const ALEGATOS: Opcion[] = [
  {
    id: "a",
    texto: "Señoría, la empresa es irresponsable y siempre hace lo mismo. Exigimos justicia para nuestra clienta.",
    calidad: "error",
    porque: "Ataca sin contar qué pasó ni cómo lo vas a probar. El alegato de apertura anuncia los hechos y la prueba.",
  },
  {
    id: "b",
    texto: segun(
      "Señoría: este es un caso sobre una maniobra imprudente. El 3 de abril, una camioneta de Envíos Rápidos retrocedió sin mirar y aplastó la bicicleta de Lucía. Lo va a contar Ramón Díaz, el guardia que lo vio. El dueño de la camioneta responde por el riesgo de la cosa (art. 1757 CCyCN). Vamos a pedir que pague el arreglo.",
      "Señoría: este es un caso sobre una maniobra imprudente. El 3 de abril, una camioneta de Envíos Rápidos retrocedió sin mirar y aplastó la bicicleta de Lucía. Lo va a contar Ramón Díaz, el guardia que lo vio. El motorista actuó con negligencia y la empresa responde por su dependiente (arts. 2080 y 2073 CC). Vamos a pedir que pague el arreglo.",
    ),
    calidad: "brillante",
    porque: "Tiene todo: tema del caso, hechos, prueba, derecho y un pedido concreto.",
  },
  {
    id: "c",
    texto: "Señoría: pedimos que gane nuestra clienta.",
    calidad: "imprecisa",
    porque: "Tiene un pedido, pero no cuenta qué pasó ni con qué prueba lo vas a demostrar.",
  },
];

const DIRECTO: (Opcion & { objecion?: MotivoObjecion })[] = [
  {
    id: "a",
    texto: "¿No es cierto que la camioneta chocó la bicicleta?",
    calidad: "error",
    porque: "Es sugestiva: le pusiste la respuesta en la boca a tu propio testigo. En el directo está vedada.",
    objecion: "sugestiva",
  },
  {
    id: "b",
    texto: "¿Qué vio el 3 de abril en el patio de la facultad?",
    calidad: "brillante",
    porque: "Abierta y concreta: el testigo relata con sus palabras lo que vio.",
  },
  {
    id: "c",
    texto: segun("¿Vio el choque y anotó la patente?", "¿Vio el choque y anotó la placa?"),
    calidad: "imprecisa",
    porque: "Es compuesta: son dos preguntas en una. Una idea por pregunta.",
    objecion: "compuesta",
  },
];

const CONTRA: (Opcion & { objecion?: MotivoObjecion; respuesta?: string })[] = [
  {
    id: "a",
    texto: "¿Qué estaba haciendo usted cuando retrocedió?",
    calidad: "imprecisa",
    porque: `Es abierta: en el ${V.contraexamen} le das espacio al testigo para reforzar su versión. Afirmá y pedí confirmación.`,
    respuesta: "Estaba haciendo mi trabajo, como siempre, con mucho cuidado, mirando los espejos y atento a todo.",
  },
  {
    id: "b",
    texto: "Usted iba mirando el celular mientras retrocedía, ¿correcto?",
    calidad: "brillante",
    porque: "Cerrada, corta y sobre una debilidad: el testigo tuvo que admitirla.",
  },
  {
    id: "c",
    texto: "¿Usted iba con el celular, apurado y sin mirar los espejos?",
    calidad: "imprecisa",
    porque: "Es compuesta: tres afirmaciones juntas. El testigo elige qué contestar y la contraparte la puede objetar.",
    objecion: "compuesta",
  },
];

const CIERRES: (Opcion & { observacion?: string })[] = [
  {
    id: "a",
    texto: `Señoría: como dijo el perito, la camioneta iba a 60 km/h, así que la culpa es del ${segun("chofer", "motorista")}.`,
    calidad: "error",
    porque: "En esta audiencia no declaró ningún perito. Nunca afirmes prueba que no se produjo: el tribunal lo advierte y perdés credibilidad.",
    observacion: "El tribunal advierte que en esta audiencia no declaró ningún perito.",
  },
  {
    id: "b",
    texto: segun(
      "Señoría: Ramón Díaz vio a la camioneta retroceder sin mirar, y el propio chofer admitió que iba mirando el celular. La camioneta es una cosa riesgosa y su dueño responde (arts. 1757 y 1758 CCyCN). Pedimos que se condene a Envíos Rápidos a pagar el arreglo de la bicicleta.",
      "Señoría: Ramón Díaz vio a la camioneta retroceder sin mirar, y el propio motorista admitió que iba viendo el celular. Actuó con negligencia, y la empresa responde por los actos de su dependiente (arts. 2080 y 2073 CC). Pedimos que se condene a Envíos Rápidos a pagar el arreglo de la bicicleta.",
    ),
    calidad: "brillante",
    porque: "Conecta la prueba que se produjo con el derecho y cierra con un pedido concreto.",
  },
  {
    id: "c",
    texto: "Señoría: creo que quedó todo claro. Gracias.",
    calidad: "imprecisa",
    porque: "No recuerda qué se probó, no cita derecho y no pide nada concreto.",
  },
];

type Beat = "intro" | "sala" | "tablero" | "apertura" | "alegato" | "directo" | "libre" | "objecion1" | "objecion2" | "contra" | "cierre" | "sentencia" | "final";
const BEATS: Beat[] = ["intro", "sala", "tablero", "apertura", "alegato", "directo", "libre", "objecion1", "objecion2", "contra", "cierre", "sentencia", "final"];
const CONTADOS: Beat[] = BEATS.filter((b) => b !== "intro" && b !== "final");

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Tutorial() {
  const router = useRouter();
  const perfil = useStore((s) => s.perfil);
  const ajustes = useStore((s) => s.ajustes);
  const tutorial = useStore((s) => s.tutorial);
  const completarTutorial = useStore((s) => s.completarTutorial);
  const sonar = useSonido();

  const [beat, setBeat] = useState<Beat>("intro");
  const [acta, setActa] = useState<EntradaActa[]>([]);
  const [nuevas, setNuevas] = useState<Set<string>>(() => new Set());
  const [medidores, setMedidores] = useState({ conviccion: 0, credibilidad: 70, combo: 0, xp: 0 });
  const [registro, setRegistro] = useState<Sesion["registro"]>([]);
  const [flotantes, setFlotantes] = useState<Flotante[]>([]);
  const [errores, setErrores] = useState(0);
  const [descartadas, setDescartadas] = useState<string[]>([]);
  const [devolucion, setDevolucion] = useState<{ calidad: Calidad; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState<{ quien: Activo; nombre: string; accion: string } | null>(null);
  const [ventanaKey, setVentanaKey] = useState(0);
  const [estadoTomas, setEstadoTomas] = useState<EstadoTestigo>("nervioso");
  const [libre, setLibre] = useState("");
  const corrido = useRef(new Set<Beat>());

  const nombre = perfil?.nombre ?? "Vos";
  const idxContado = CONTADOS.indexOf(beat);
  // Mientras se recorre la sala, el acta muestra unas líneas de ejemplo: vacía no se entiende qué es.
  const muestra = useMemo(
    () => [
      entrada(0, "sistema", "", "Ejemplo de acta. La tuya empieza cuando el juez abra la audiencia.", "nota"),
      entrada(0, "juez", JUEZ.nombre, `Se llama a declarar al testigo. Tiene la palabra la parte ${V.actora}.`, "nota"),
      entrada(0, "A", nombre, "¿Dónde estaba usted cuando ocurrió el hecho?", "pregunta", { forma: "abierta", calidad: "buena", porque: "Pregunta abierta: deja que el testigo cuente." }),
      entrada(0, "testigo", segun("Carmen Ledesma", "Carmen Salazar"), "En la garita de la entrada, a unos diez metros.", "respuesta"),
    ],
    [nombre],
  );
  const enRecorrido = beat === "intro" || beat === "sala" || beat === "tablero";

  /* ---------------- utilidades ---------------- */

  const decir = useCallback(
    (...es: EntradaActa[]) => {
      setActa((a) => [...a, ...es]);
      setNuevas((n) => {
        const m = new Set(n);
        es.forEach((e) => m.add(e.id));
        return m;
      });
      if (ajustes.voz)
        for (const e of es) {
          if (e.hablante === "juez") hablar(e.texto, "juez");
          else if (e.hablante === "testigo") hablar(e.texto, "testigo");
          else if (e.hablante === "B") hablar(e.texto, "rival");
        }
    },
    [ajustes.voz],
  );

  const ganar = useCallback((xp: number, texto?: string, tono: Flotante["tono"] = "sol") => {
    if (xp) setMedidores((m) => ({ ...m, xp: m.xp + xp }));
    const id = uid("f");
    setFlotantes((f) => [...f, { id, texto: texto ?? `+${xp} XP`, tono }]);
    setTimeout(() => setFlotantes((f) => f.filter((x) => x.id !== id)), 1300);
  }, []);

  const mover = useCallback((delta: number, cred: number, texto: string) => {
    setMedidores((m) => aplicarEfecto(m, "A", delta, cred));
    if (delta) setRegistro((r) => [...(r ?? []), { id: uid("m"), paso: 0, delta, texto }]);
  }, []);

  const fallar = useCallback(
    (calidad: Calidad, texto: string, opcionId?: string) => {
      setErrores((e) => e + 1);
      setDevolucion({ calidad, texto });
      if (opcionId) setDescartadas((d) => [...d, opcionId]);
      sonar("error");
    },
    [sonar],
  );

  const siguiente = useCallback(() => {
    setDevolucion(null);
    setDescartadas([]);
    setBeat((b) => BEATS[Math.min(BEATS.length - 1, BEATS.indexOf(b) + 1)]);
  }, []);

  useEffect(() => () => callar(), []);

  /* ---------------- pasos automáticos ---------------- */

  useEffect(() => {
    if (corrido.current.has(beat)) return;
    corrido.current.add(beat);
    const t = setTimeout(async () => {
      if (beat === "apertura") {
        setOcupado({ quien: "juez", nombre: JUEZ.nombre, accion: "ingresa a la sala…" });
        await esperar(900);
        setOcupado(null);
        sonar("martillo");
        decir(
          entrada(
            0,
            "juez",
            JUEZ.nombre,
            `Se da inicio a la audiencia en ${segun("los autos", "el proceso")} ${CASO.caratula}. Están presentes la parte ${V.actora}, a cargo de ${nombre}, y la parte demandada, a cargo de la ${RIVAL.nombre}. Tiene la palabra la parte ${V.actora} para su alegato de apertura.`,
            "apertura",
          ),
        );
        await esperar(1500);
        siguiente();
      }
      if (beat === "directo") {
        decir(
          entrada(1, "sistema", "", `${mayuscula(V.examenDirecto)} de ${RAMON.nombre}`, "nota"),
          entrada(1, "juez", JUEZ.nombre, `Se llama a declarar a ${RAMON.nombre}. ¿Jura decir verdad? — "Sí, lo juro." Tiene la palabra la parte ${V.actora}.`, "nota"),
        );
      }
      if (beat === "objecion1") {
        decir(
          entrada(2, "sistema", "", `${mayuscula(V.examenDirecto)} de ${TOMAS.nombre} · la contraparte pregunta`, "nota"),
          entrada(2, "juez", JUEZ.nombre, `Se llama a declarar a ${TOMAS.nombre}. ¿Jura decir verdad? — "Sí, lo juro." Tiene la palabra la parte demandada.`, "nota"),
        );
        await esperar(900);
        decir(entrada(2, "B", RIVAL.nombre, "¿No es cierto que usted manejaba despacio y con cuidado?", "pregunta"));
      }
      if (beat === "objecion2") {
        await esperar(500);
        decir(entrada(2, "B", RIVAL.nombre, `¿Qué hizo después de ${segun("estacionar", "parquear")} la camioneta?`, "pregunta"));
      }
      if (beat === "contra") {
        decir(
          entrada(3, "sistema", "", `${mayuscula(V.contraexamen)} de ${TOMAS.nombre}`, "nota"),
          entrada(3, "juez", JUEZ.nombre, `Le recuerdo a ${TOMAS.nombre} que sigue bajo juramento. Tiene la palabra la parte ${V.actora} para el ${V.contraexamen}.`, "nota"),
        );
      }
      if (beat === "sentencia") {
        decir(entrada(4, "sistema", "", "Sentencia", "nota"));
        setOcupado({ quien: "juez", nombre: JUEZ.nombre, accion: "delibera…" });
        await esperar(1600);
        setOcupado(null);
        sonar("martillo");
        decir(
          entrada(
            4,
            "juez",
            JUEZ.nombre,
            segun(
              "Se hace lugar a la demanda: Envíos Rápidos S.R.L. deberá pagar el arreglo de la bicicleta. El testimonio del guardia y la admisión del chofer acreditan la maniobra imprudente; el dueño de la camioneta responde por el riesgo de la cosa (arts. 1757 y 1758 CCyCN).",
              "Se estima la demanda: Envíos Rápidos, S.A. de C.V., deberá pagar el arreglo de la bicicleta. El testimonio del guardia y la admisión del motorista acreditan la maniobra negligente, y la empresa responde por su dependiente (arts. 2080 y 2073 CC).",
            ),
            "veredicto",
          ),
        );
        await esperar(2600);
        siguiente();
      }
    }, 0);
    return () => clearTimeout(t);
  }, [beat, decir, nombre, siguiente, sonar]);

  /* ---------------- interacciones ---------------- */

  const elegirAlegato = async (o: Opcion) => {
    if (o.calidad !== "brillante") return fallar(o.calidad, o.porque, o.id);
    setDevolucion({ calidad: "brillante", texto: o.porque });
    sonar("acierto");
    decir(entrada(0, "A", nombre, o.texto, "alegato", { citas: extraerCitas(o.texto, CASO.normas), calidad: "brillante", porque: o.porque }));
    mover(8, 2, "Alegato de apertura completo y concreto");
    ganar(errores === 0 ? 20 : 10);
    await esperar(1400);
    setDevolucion(null);
    setOcupado({ quien: "rival", nombre: RIVAL.nombre, accion: "se pone de pie para alegar…" });
    await esperar(900);
    setOcupado(null);
    decir(
      entrada(
        0,
        "B",
        RIVAL.nombre,
        segun(
          "Señoría: la bicicleta estaba mal estacionada, en la zona de carga. El chofer maniobró con cuidado. Vamos a pedir el rechazo de la demanda.",
          "Señoría: la bicicleta estaba mal parqueada, en la zona de carga. El motorista maniobró con cuidado. Vamos a pedir que se desestime la demanda.",
        ),
        "alegato",
      ),
    );
    mover(-4, 0, `Alegato de ${RIVAL.nombre}`);
    await esperar(1800);
    siguiente();
  };

  const elegirDirecto = async (o: (typeof DIRECTO)[number]) => {
    decir(entrada(1, "A", nombre, o.texto, "pregunta", { forma: formaPregunta(o.texto), calidad: o.calidad, porque: o.porque }));
    if (o.objecion) {
      await esperar(600);
      decir(entrada(1, "B", RIVAL.nombre, `Objeción, Señoría: la pregunta es ${MOTIVOS[o.objecion].nombre.toLowerCase()}.`, "objecion", { motivo: o.objecion }));
      await esperar(600);
      decir(entrada(1, "juez", JUEZ.nombre, "Ha lugar. Reformule la pregunta.", "resolucion", { haLugar: true }));
      sonar("sello");
      mover(-2, -4, "La contraparte objetó con éxito tu pregunta");
      return fallar(o.calidad, o.porque, o.id);
    }
    setDevolucion({ calidad: o.calidad, texto: o.porque });
    sonar("acierto");
    setOcupado({ quien: "testigo", nombre: RAMON.nombre, accion: "recuerda…" });
    await esperar(800);
    setOcupado(null);
    decir(
      entrada(
        1,
        "testigo",
        RAMON.nombre,
        segun(
          "Estaba en la garita. Vi una camioneta de reparto que entró marcha atrás, rápido, sin nadie que la guiara, y se llevó puesta una bicicleta que estaba atada al bicicletero.",
          "Estaba en la garita. Vi una camioneta de reparto que entró marcha atrás, rápido, sin nadie que la guiara, y le pasó encima a una bicicleta que estaba amarrada en el parqueo de bicicletas.",
        ),
        "respuesta",
      ),
    );
    mover(7, 1, "Tu testigo relató la maniobra con detalle");
    ganar(errores === 0 ? 15 : 8);
    await esperar(1800);
    siguiente();
  };

  const enviarLibre = async () => {
    const t = libre.trim();
    if (!t) return;
    const forma = formaPregunta(t);
    if (forma !== "abierta") {
      const motivo =
        forma === "sugestiva"
          ? "Esa pregunta es sugestiva: sugiere la respuesta. Empezala con qué, cómo, dónde o describa."
          : forma === "compuesta"
            ? "Son dos preguntas en una. Elegí una sola idea."
            : "Es cerrada: se responde por sí o por no. En el directo conviene que el testigo relate. Empezala con qué, cómo, dónde o describa.";
      return fallar(forma === "sugestiva" ? "error" : "imprecisa", motivo);
    }
    setLibre("");
    decir(entrada(1, "A", nombre, t, "pregunta", { forma, calidad: "buena", porque: "Abierta: el testigo cuenta con sus palabras." }));
    setDevolucion({ calidad: "buena", texto: "Pregunta abierta: el testigo cuenta con sus palabras." });
    sonar("acierto");
    setOcupado({ quien: "testigo", nombre: RAMON.nombre, accion: "piensa…" });
    await esperar(800);
    setOcupado(null);
    const r = segun(/dónde|donde|lugar|bicicletero|estacion|ubica/i, /dónde|donde|lugar|parqueo|parque|estacion|ubica/i).test(t)
      ? segun(
          "La bici estaba en el bicicletero, pegado a la pared, fuera de la zona de carga. Ahí estacionan todos los estudiantes.",
          "La bicicleta estaba en el parqueo de bicicletas, pegado a la pared, fuera de la zona de carga. Ahí parquean todos los estudiantes.",
        )
      : segun(/cómo|como|describa|manej|maniobr|chofer|conduc/i, /cómo|como|describa|manej|maniobr|motorista|chofer|conduc/i).test(t)
        ? segun("El chofer venía mirando el celular. No tocó bocina ni frenó hasta que sintió el golpe.", "El motorista venía viendo el celular. No pitó ni frenó hasta que sintió el golpe.")
        : segun(
            "Lo que le dije: la camioneta retrocedió sin mirar. La bici estaba en el bicicletero, fuera de la zona de carga.",
            "Lo que le dije: la camioneta retrocedió sin mirar. La bicicleta estaba en el parqueo de bicicletas, fuera de la zona de carga.",
          );
    decir(entrada(1, "testigo", RAMON.nombre, r, "respuesta"));
    mover(5, 1, "Tu testigo aportó un dato clave");
    ganar(12);
    await esperar(1500);
    decir(entrada(1, "A", nombre, "Sin más preguntas, Señoría.", "nota"));
    await esperar(900);
    siguiente();
  };

  const objecion1 = async (m: MotivoObjecion | null) => {
    if (!m) {
      fallar("imprecisa", "Se te pasó: la pregunta era sugestiva. El abogado le dictó la respuesta a su propio testigo. Volvé a intentarlo: tocá ¡Objeción!");
      setVentanaKey((k) => k + 1);
      return;
    }
    decir(entrada(2, "A", nombre, `Objeción, Señoría: la pregunta es ${MOTIVOS[m].nombre.toLowerCase()}.`, "objecion", { motivo: m, calidad: m === "sugestiva" ? "brillante" : "buena" }));
    await esperar(600);
    if (m === "sugestiva") {
      decir(entrada(2, "juez", JUEZ.nombre, "Ha lugar. La pregunta sugiere la respuesta a su propio testigo. Reformule.", "resolucion", { haLugar: true }));
      sonar("sello");
      setDevolucion({ calidad: "brillante", texto: "¡Bien visto! En el directo, la pregunta sugestiva está vedada." });
      setMedidores((x) => ({ ...x, combo: x.combo + 1 }));
      mover(3, 4, "Objeción admitida");
      ganar(20);
    } else {
      decir(entrada(2, "juez", JUEZ.nombre, "Ha lugar, aunque por otro motivo: la pregunta es sugestiva.", "resolucion", { haLugar: true }));
      sonar("sello");
      fallar("buena", `Hiciste bien en objetar, pero el motivo era sugestiva, no ${MOTIVOS[m].nombre.toLowerCase()}.`);
      mover(2, 1, "Objeción admitida por otro motivo");
      ganar(8);
    }
    await esperar(800);
    decir(entrada(2, "B", RIVAL.nombre, "Retiro la pregunta, Señoría.", "nota"));
    await esperar(1500);
    siguiente();
  };

  const objecion2 = async (m: MotivoObjecion | null) => {
    if (m) {
      decir(entrada(2, "A", nombre, `Objeción, Señoría: la pregunta es ${MOTIVOS[m].nombre.toLowerCase()}.`, "objecion", { motivo: m, calidad: "error" }));
      await esperar(600);
      decir(entrada(2, "juez", JUEZ.nombre, "No ha lugar. Es una pregunta abierta y pertinente. El testigo puede responder.", "resolucion", { haLugar: false }));
      sonar("sello");
      fallar("error", "No toda pregunta se objeta. Esta era abierta y correcta: objetar sin motivo te resta credibilidad.");
      mover(-1, -5, "Objeción rechazada");
      ganar(0, "−5 credibilidad", "sello");
    } else {
      setDevolucion({ calidad: "buena", texto: "Bien: era una pregunta abierta y correcta. Dejarla pasar también es saber objetar." });
      sonar("acierto");
      ganar(8);
    }
    await esperar(700);
    decir(entrada(2, "testigo", TOMAS.nombre, "Bajé a entregar un paquete y, cuando volví a mover la camioneta, sentí un golpe atrás.", "respuesta"));
    mover(-3, 0, `El ${segun("chofer", "motorista")} dio su versión`);
    await esperar(1200);
    decir(entrada(2, "B", RIVAL.nombre, "No hay más preguntas, Señoría.", "nota"));
    await esperar(1500);
    siguiente();
  };

  const elegirContra = async (o: (typeof CONTRA)[number]) => {
    decir(entrada(3, "A", nombre, o.texto, "pregunta", { forma: formaPregunta(o.texto), calidad: o.calidad, porque: o.porque }));
    if (o.objecion) {
      await esperar(600);
      decir(entrada(3, "B", RIVAL.nombre, `Objeción, Señoría: la pregunta es ${MOTIVOS[o.objecion].nombre.toLowerCase()}.`, "objecion", { motivo: o.objecion }));
      await esperar(600);
      decir(entrada(3, "juez", JUEZ.nombre, segun("Ha lugar. Una pregunta por vez, letrado.", "Ha lugar. Una pregunta a la vez, licenciado."), "resolucion", { haLugar: true }));
      sonar("sello");
      mover(-2, -4, "La contraparte objetó con éxito tu pregunta");
      return fallar(o.calidad, o.porque, o.id);
    }
    if (o.respuesta) {
      await esperar(600);
      decir(entrada(3, "testigo", TOMAS.nombre, o.respuesta, "respuesta"));
      setEstadoTomas("seguro");
      mover(-3, 0, "El testigo reforzó su versión");
      return fallar(o.calidad, o.porque, o.id);
    }
    setOcupado({ quien: "testigo", nombre: TOMAS.nombre, accion: "duda…" });
    await esperar(1100);
    setOcupado(null);
    decir(entrada(3, "testigo", TOMAS.nombre, "…Sí. Estaba viendo la dirección de la entrega.", "respuesta"));
    setEstadoTomas("incómodo");
    setDevolucion({ calidad: "brillante", texto: o.porque });
    sonar("acierto");
    mover(10, 2, segun("El chofer admitió que iba mirando el celular", "El motorista admitió que iba viendo el celular"));
    ganar(errores === 0 ? 20 : 10);
    await esperar(1700);
    decir(entrada(3, "A", nombre, "Sin más preguntas, Señoría.", "nota"));
    await esperar(900);
    siguiente();
  };

  const elegirCierre = async (o: (typeof CIERRES)[number]) => {
    if (o.calidad !== "brillante") {
      if (o.observacion) {
        decir(entrada(4, "A", nombre, o.texto, "alegato", { calidad: o.calidad, porque: o.porque }));
        await esperar(600);
        decir(entrada(4, "juez", JUEZ.nombre, o.observacion, "nota"));
        mover(-4, -5, "Invocaste prueba que no existe");
      }
      return fallar(o.calidad, o.porque, o.id);
    }
    decir(entrada(4, "A", nombre, o.texto, "alegato", { citas: extraerCitas(o.texto, CASO.normas), calidad: "brillante", porque: o.porque }));
    setDevolucion({ calidad: "brillante", texto: o.porque });
    sonar("acierto");
    mover(12, 2, "Alegato final anclado en la prueba");
    ganar(errores === 0 ? 20 : 10);
    await esperar(1800);
    siguiente();
  };

  /* ---------------- fin ---------------- */

  const estrellas = errores <= 1 ? 3 : errores <= 3 ? 2 : 1;
  const xpFinal = 60 + medidores.xp;
  useEffect(() => {
    if (beat === "final") {
      completarTutorial(estrellas, xpFinal);
      sonar("nivel");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat]);

  const primeraAudiencia = () => {
    const st = useStore.getState();
    const caso = casoRecomendado(st.habilidades, st.historial, st.perfil?.fueros ?? [], st.casosIA).caso;
    const s = nuevaSesion(caso, "A", rivalRecomendado(st.elo, st.vencidos), JUECES[0].id, st.ajustes.modo);
    st.guardarSesion(s);
    router.push(`/sala/${caso.id}?sesion=${s.id}`);
  };

  /* ---------------- render ---------------- */

  const sesionVista = {
    parte: "A",
    medidores,
    registro,
    modo: "guiado",
  } as unknown as Sesion;

  const ultimo = [...acta].reverse().find((e) => e.hablante !== "sistema");
  const activo: Activo = ocupado
    ? ocupado.quien
    : ["alegato", "directo", "libre", "contra", "cierre"].includes(beat)
      ? "usuario"
      : ultimo
        ? ultimo.hablante === "juez"
          ? "juez"
          : ultimo.hablante === "testigo"
            ? "testigo"
            : ultimo.hablante === "A"
              ? "usuario"
              : "rival"
        : null;
  const testigo = beat === "directo" || beat === "libre" ? RAMON : ["objecion1", "objecion2", "contra"].includes(beat) ? TOMAS : null;
  const estadoTestigo: EstadoTestigo | null = testigo ? (testigo.id === "ramon" ? "sereno" : estadoTomas) : null;
  const foco = (zona: string) => (beat === "sala" && zona === "acta") || (beat === "tablero" && zona === "tablero");

  const guias: Partial<Record<Beat, string>> = {
    sala: "Esta es la sala. En el centro está el acta: todo lo que se dice queda registrado, y cada intervención tuya recibe una marca, como la «!» de esa pregunta bien hecha. Arriba, el estrado muestra quién tiene la palabra.",
    tablero: "El tablero muestra hacia dónde se inclina el tribunal y, debajo, por qué se movió. Tu credibilidad baja si objetás sin motivo. Cada acierto suma XP.",
    alegato: "Primero, los alegatos de apertura. Representás a Lucía. Elegí el mejor alegato.",
    directo: `Ahora interrogás a tu testigo, Ramón. En el ${V.examenDirecto} las preguntas son abiertas: dejá que el testigo cuente. Elegí tu primera pregunta.`,
    libre: "Ahora escribí vos una pregunta abierta para Ramón. Empezala con qué, cómo, dónde o describa.",
    objecion1: "Ahora pregunta la contraparte a su propio testigo. Si la pregunta es indebida, objetá antes de que conteste: tocá ¡Objeción! y elegí el motivo.",
    objecion2: "Otra pregunta de la contraparte. ¿Objetás o la dejás pasar?",
    contra: segun(
      "Ahora contraexaminás al chofer. En el contraexamen, preguntas cerradas y cortas sobre sus debilidades. Elegí.",
      "Ahora contrainterrogás al motorista. En el contrainterrogatorio, preguntas cerradas y cortas sobre sus debilidades. Elegí.",
    ),
    cierre: "Último paso: el alegato final. Conectá la prueba que se produjo con el derecho y pedí algo concreto.",
  };

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-3 border-b border-linea/60 bg-tinta-hondo/80 px-3 py-2.5 sm:px-5">
        <Link href="/" className="rounded-lg p-2 text-niebla hover:bg-pizarra hover:text-papel" aria-label="Salir del tutorial">
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            Tutorial · {CASO.titulo}
          </p>
          <div className="mt-1.5 flex max-w-md gap-1" aria-label={`Paso ${Math.max(1, idxContado + 1)} de ${CONTADOS.length}`}>
            {CONTADOS.map((b, i) => (
              <span key={b} className={cx("h-1 flex-1 rounded-full", i < idxContado ? "bg-celeste" : i === idxContado ? "bg-sol" : "bg-linea")} />
            ))}
          </div>
        </div>
        <span className="text-sm font-semibold text-sol">{medidores.xp} XP</span>
        <Link href="/" className="tactil text-xs text-niebla hover:text-papel">
          Saltear
        </Link>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="flex min-h-0 min-w-0 flex-col">
          <TableroCompacto sesion={sesionVista} etapa={beat === "sala" || beat === "tablero" ? "Recorrido por la sala" : "Mini audiencia"} flotantes={flotantes} />
          <Estrado activo={activo} testigo={testigo} estado={estadoTestigo} nombreUsuario={nombre} nombreRival={RIVAL.nombre} nombreJuez={JUEZ.nombre} />
          <div className={cx("min-h-0 flex-1", foco("acta") && "foco-tutorial m-2")}>
            <Acta
              entradas={enRecorrido && !acta.length ? muestra : acta}
              parteUsuario="A"
              nuevas={nuevas}
              modo="guiado"
              pie={ocupado ? <Pensando nombre={ocupado.nombre} accion={ocupado.accion} rol={rolDeActivo(ocupado.quien)} /> : null}
            />
          </div>

          <div className="border-t border-linea/60 bg-tinta-hondo/70 px-4 py-3 sm:px-8">
            <div className="mx-auto flex max-w-2xl flex-col gap-3">
              {guias[beat] && (
                <Guia paso={idxContado + 1} total={CONTADOS.length}>
                  <ConGlosario texto={guias[beat]!} />
                </Guia>
              )}
              <AnimatePresence>
                {devolucion && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={cx(
                      "flex items-start gap-2 rounded-xl border px-3 py-2 text-[13.5px]",
                      devolucion.calidad === "brillante" || devolucion.calidad === "buena" ? "border-ruda/40 bg-ruda/10" : "border-sello/40 bg-sello/10",
                    )}
                  >
                    <InsigniaCalidad calidad={devolucion.calidad} />
                    <p className="flex-1">
                      <ConGlosario texto={devolucion.texto} />
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {(beat === "sala" || beat === "tablero") && (
                <Boton onClick={siguiente} className="self-end px-6">
                  Siguiente
                </Boton>
              )}
              {beat === "alegato" && !ocupado && acta.every((e) => e.tipo !== "alegato") && (
                <Opciones opciones={ALEGATOS} descartadas={descartadas} onElegir={(o) => void elegirAlegato(o)} />
              )}
              {beat === "directo" && !ocupado && !acta.some((e) => e.paso === 1 && e.tipo === "respuesta") && (
                <Opciones opciones={DIRECTO} descartadas={descartadas} onElegir={(o) => void elegirDirecto(o as (typeof DIRECTO)[number])} />
              )}
              {beat === "libre" && !ocupado && acta.filter((e) => e.paso === 1 && e.tipo === "respuesta").length < 2 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void enviarLibre();
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={libre}
                    onChange={(e) => {
                      setLibre(e.target.value);
                      if (devolucion && devolucion.calidad !== "buena") setDevolucion(null);
                    }}
                    autoFocus
                    maxLength={300}
                    placeholder={`Por ejemplo: ¿Dónde estaba ${segun("estacionada", "parqueada")} la bicicleta?`}
                    aria-label="Tu pregunta abierta"
                    className="min-w-0 flex-1 rounded-xl border border-linea bg-pizarra px-4 py-3 text-[15px] outline-none placeholder:text-niebla/60 focus:border-celeste"
                  />
                  <button type="submit" disabled={!libre.trim()} aria-label="Preguntar" className="grid size-12 place-items-center rounded-xl bg-celeste text-tinta-hondo disabled:opacity-40">
                    <Send size={18} />
                  </button>
                </form>
              )}
              {beat === "objecion1" && acta.some((e) => e.paso === 2 && e.tipo === "pregunta") && !acta.some((e) => e.paso === 2 && e.tipo === "resolucion") && (
                <VentanaObjecion key={ventanaKey} tipoExamen="directo" segundos={10} sinLimite onObjetar={(m) => void objecion1(m)} onDejar={() => void objecion1(null)} />
              )}
              {beat === "objecion2" && acta.filter((e) => e.paso === 2 && e.tipo === "pregunta").length === 2 && !acta.some((e) => e.paso === 2 && e.tipo === "respuesta") && !ocupado && (
                <VentanaObjecion key="o2" tipoExamen="directo" segundos={10} sinLimite onObjetar={(m) => void objecion2(m)} onDejar={() => void objecion2(null)} />
              )}
              {beat === "contra" && !ocupado && !acta.some((e) => e.paso === 3 && e.tipo === "respuesta" && e.texto.startsWith("…Sí")) && (
                <Opciones opciones={CONTRA} descartadas={descartadas} onElegir={(o) => void elegirContra(o as (typeof CONTRA)[number])} />
              )}
              {beat === "cierre" && !ocupado && !acta.some((e) => e.paso === 4 && e.calidad === "brillante") && (
                <Opciones opciones={CIERRES} descartadas={descartadas} onElegir={(o) => void elegirCierre(o as (typeof CIERRES)[number])} />
              )}
            </div>
          </div>
        </section>

        <aside className={cx("hidden min-h-0 border-l border-linea/50 bg-tinta-hondo/60 lg:block", foco("tablero") && "foco-tutorial m-2")}>
          <Tablero caso={CASO} sesion={sesionVista} juez={JUEZ} rival={RIVAL} guia={null} intencion={null} flotantes={flotantes} mentor={[]} />
        </aside>
      </div>

      <AnimatePresence>
        {beat === "intro" && (
          <Superpuesto>
            <Logo className="text-xl" />
            <h1 className="titular mt-6 text-[32px] sm:text-[40px]">Tu primera audiencia, en cinco minutos</h1>
            <p className="mt-3 text-niebla">
              Vas a alegar, interrogar a un testigo, objetar y pedir sentencia en un caso corto: una bicicleta aplastada por una camioneta de reparto. Si te equivocás, el mentor te explica y volvés a intentar.
            </p>
            <ul className="mt-5 grid grid-cols-2 gap-2 text-sm">
              {["Cómo se ordena una audiencia", "Preguntas abiertas y cerradas", "Cuándo objetar (y cuándo no)", "Alegar con la prueba"].map((x) => (
                <li key={x} className="flex items-start gap-2 rounded-lg border border-linea/60 bg-tinta-hondo/50 px-3 py-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-celeste" aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
            <Boton onClick={siguiente} className="mt-7 w-full py-3.5 text-base">
              Empezar
            </Boton>
            {tutorial?.hecho && <p className="mt-3 text-center text-xs text-niebla">Ya lo completaste: esta vez suma práctica, no XP.</p>}
          </Superpuesto>
        )}
        {beat === "final" && (
          <Superpuesto>
            <div className="flex justify-center gap-2" aria-label={`${estrellas} de 3 estrellas`}>
              {[1, 2, 3].map((i) => (
                <motion.span key={i} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2 * i, type: "spring", stiffness: 300 }}>
                  <Star size={44} className={i <= estrellas ? "fill-sol text-sol" : "text-linea"} />
                </motion.span>
              ))}
            </div>
            <h1 className="mt-6 flex justify-center">
              <Sello animar retraso={0.75} rotar={-5} className="text-[22px]">
                Juramento prestado
              </Sello>
            </h1>
            <p className="mt-4 text-center text-niebla">
              Ganaste tu primera audiencia de práctica{errores ? ` con ${errores} ${errores === 1 ? "tropiezo" : "tropiezos"}` : " sin un solo error"}.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <span className="rounded-full bg-sol/15 px-4 py-1.5 text-sm font-semibold text-sol-tinta">+{xpFinal} XP</span>
              <span className="flex items-center gap-1.5 rounded-full bg-violeta/15 px-4 py-1.5 text-sm text-violeta-claro">
                <Award size={14} /> Logro desbloqueado
              </span>
            </div>
            <ul className="mt-6 flex flex-col gap-2 text-sm">
              <li>✓ El alegato de apertura cuenta qué pasó, cómo lo vas a probar y qué pedís.</li>
              <li>✓ En el directo, preguntas abiertas; en el {V.contraexamen}, cerradas.</li>
              <li>✓ Se objeta lo indebido; lo correcto se deja pasar.</li>
              <li>✓ El alegato final usa solo la prueba que se produjo.</li>
            </ul>
            <Boton onClick={primeraAudiencia} className="mt-7 w-full py-3.5 text-base">
              Litigar mi primera audiencia real
            </Boton>
            <Link href="/" className="mt-3 block text-center text-sm text-niebla hover:text-papel">
              Ir al despacho
            </Link>
          </Superpuesto>
        )}
      </AnimatePresence>
    </div>
  );
}

function Guia({ paso, total, children }: { paso: number; total: number; children: ReactNode }) {
  return (
    <div className="relative rounded-lg bg-sol/[0.07] py-3 pr-4 pl-5 text-[14px] leading-relaxed before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:rounded-l-lg before:bg-sol">
      <p className="mb-1 text-[11px] font-semibold text-sol">
        Mentor, paso {paso} de {total}
      </p>
      {children}
    </div>
  );
}

function Opciones<T extends Opcion>({ opciones, descartadas, onElegir }: { opciones: T[]; descartadas: string[]; onElegir: (o: T) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {opciones.map((o, i) => {
        const descartada = descartadas.includes(o.id);
        return (
          <button
            key={o.id}
            onClick={() => onElegir(o)}
            disabled={descartada}
            className={cx(
              "flex gap-3 rounded-xl border px-4 py-3 text-left text-[14px] leading-relaxed transition-colors",
              descartada ? "border-sello/30 bg-sello/5 text-niebla line-through decoration-sello/50" : "border-linea bg-pizarra/60 hover:border-celeste hover:bg-pizarra",
            )}
          >
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border border-linea bg-tinta-hondo/60 text-[11px] font-semibold text-niebla">{String.fromCharCode(65 + i)}</span>
            <span>{o.texto}</span>
          </button>
        );
      })}
    </div>
  );
}

function Superpuesto({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-tinta-hondo/85 p-5 backdrop-blur-sm">
      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="barra-fina max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-linea/80 bg-pizarra p-7 shadow-[0_40px_80px_-30px_rgb(20_33_61/0.28)]"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
