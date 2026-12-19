"use client";

import { ArrowLeft, BookOpen, Check, Gauge, Lightbulb, MessagesSquare, Network, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { patronesActivos } from "@/lib/adaptativo";
import { extraerCitas, formaPregunta, uid } from "@/lib/analisis";
import { estadoInicial } from "@/lib/devolucion";
import { V, mayuscula, segun } from "@/lib/edicion";
import { callar, hablar } from "@/lib/efectos";
import { XP } from "@/lib/gamificacion";
import { esControl, useSonido, useZonaVisible } from "@/lib/hooks";
import type { AlegatoUsuario, Hechos, PreguntaRival, RespuestaPreguntaUsuario } from "@/lib/ia/esquemas";
import {
  aplicarEfecto,
  conviccionPropia,
  dimensionesDePaso,
  entrada,
  nombreEscena,
  otra,
  pasosDeSesion,
  textoApertura,
  textoLlamadoTestigo,
  textoResolucionObjecion,
  textoUltimaPalabra,
} from "@/lib/motor";
import { contextoCatedra, fallosDelCaso, juezDe, motivoProcede, rivalDe } from "@/lib/catalogo";
import { useCatalogo } from "@/lib/catedra";
import {
  NOMBRE_ESTADO,
  apellido,
  apuntaA,
  estadoTeoria,
  loQueViene,
  objetivosDelExamen,
  pistaDelExamen,
  teoriaParaEvaluar,
  toquesAlegato,
  toquesDeAlegato,
  toquesRespuesta,
} from "@/lib/teoria";
import { FUEROS } from "@/lib/casos";
import { medir, resumenOral } from "@/lib/oratoria";
import {
  actorDe,
  construirPasos,
  describirPaso,
  etapaDe,
  etapas,
  guiaPaso,
} from "@/lib/procedimiento";
import { useStore } from "@/lib/store";
import type { Caso, EntradaActa, EstadoTestigo, Evaluacion, Gesto, MetricasOrales, MotivoObjecion, Paso, PreguntaPendiente, RespuestaPendiente, Sesion, Testigo, TipoGesto } from "@/lib/types";
import { consejoGesto, senaAntes } from "@/lib/gestos";
import { ConGlosario } from "../glosario";
import { SelloIA, useEstadoIA } from "../ia";
import { Boton, Solapa, cx } from "../ui";
import { Acta, EnVivo, Pensando } from "./acta";
import { MenuAjustes } from "./ajustes";
import { BotonLitigIA } from "../litigia";
import { Compositor, type MetaEnvio, type Pista } from "./compositor";
import { TONO_ESTADO, esFemenina, rolDeActivo, rotuloEstado, type Activo } from "./estrado";
import { EscenaTestigo } from "./escena";
import { LoQueViene, Mapa } from "./mapa";
import { Expediente } from "./expediente";
import { VentanaObjecion } from "./objecion";
import { Flotantes, Tablero, type Flotante } from "./tablero";
import { ruta } from "@/lib/ruta";

/** Nombre corto de cada etapa para el encabezado (la resolución usa la primera palabra: sentencia, veredicto). */
const ETAPA_CORTA: Record<string, string> = { apertura: "Apertura", alegatos: "Alegatos", prueba: "Prueba", cierre: "Cierre" };

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Pistas de la IA por audiencia: ayudan sin reemplazar el trabajo de preparar las preguntas. */
const MAX_PISTAS = 3;
/** Corta un flujo de la sala que sigue corriendo después de salir de ella. */
class Cancelada extends Error {}
const azar = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
type Examen = Extract<Paso, { kind: "examen" }>;
type Vista = "acta" | "teoria" | "expediente" | "tablero";

interface Espera {
  quien: Activo;
  nombre: string;
  accion: string;
  /** La espera es una llamada al motor: con IA, se avisa que la respuesta la escribe Claude. */
  ia?: boolean;
}

interface AlegatoLeido {
  texto: string;
  efecto: number;
  motor: "ia" | "demo";
}

/** Lo que necesita el motor: las últimas `max` intervenciones, sin notas del mentor ni del sistema (el servidor no las lee) ni campos de la interfaz. */
function limpiar(acta: EntradaActa[], max: number) {
  return acta
    .filter((e) => e.hablante !== "mentor" && e.hablante !== "sistema")
    .slice(-max)
    .map(({ id, hablante, nombre, texto, tipo, paso, motivo, haLugar }) => ({ id, hablante, nombre, texto, tipo, paso, motivo, haLugar }));
}

export function Audiencia({ caso, sesionId }: { caso: Caso; sesionId: string }) {
  const router = useRouter();
  const sesion = useStore((s) => s.sesiones[sesionId]);
  const perfil = useStore((s) => s.perfil)!;
  const ajustes = useStore((s) => s.ajustes);
  /** Si el servidor tiene IA (y con qué modelo), para mostrarlo antes del primer turno. */
  const estadoIA = useEstadoIA();
  const setAjustes = useStore((s) => s.setAjustes);
  const sonar = useSonido();
  const cat = useCatalogo();
  const fuenteCitas = useMemo(
    () => ({ normasPorId: cat.normasPorId, cuerposExtra: cat.cuerposExtra, fallos: cat.fallos, fallosPertinentes: fallosDelCaso(cat, caso).map((f) => f.id) }),
    [cat, caso],
  );

  const pasos = useMemo(() => pasosDeSesion(caso, sesion), [caso, sesion]);
  const paso = pasos[sesion.pasoIdx];
  const rival = rivalDe(cat, sesion.rivalId);
  const juez = juezDe(cat, sesion.juezId);
  const parteRival = otra(sesion.parte);
  const escena = sesion.tipo === "escena";
  const pasoEscena = escena && sesion.escena !== undefined ? construirPasos(caso)[sesion.escena] : null;

  const [espera, setEspera] = useState<Espera | null>(null);
  const [ventana, setVentana] = useState<{ q: PreguntaRival; lectura: number } | null>(null);
  const [intencion, setIntencion] = useState<string | null>(null);
  const [nuevas, setNuevas] = useState<Set<string>>(() => new Set());
  const [flotantes, setFlotantes] = useState<Flotante[]>([]);
  const [continuar, setContinuar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [vista, setVista] = useState<Vista>("acta");
  const [enVivo, setEnVivo] = useState<{ nombre: string; texto: string } | null>(null);
  // Al volver a una audiencia empezada, cada testigo retoma el ánimo de su última respuesta.
  const [estados, setEstados] = useState<Record<string, EstadoTestigo>>(() =>
    Object.fromEntries(
      caso.testigos.map((t) => [t.id, sesion.acta.findLast((e) => e.tipo === "respuesta" && e.nombre === t.nombre && e.estado)?.estado ?? estadoInicial(t)]),
    ),
  );
  const estadosRef = useRef(estados);
  useEffect(() => {
    estadosRef.current = estados;
  }, [estados]);
  /** La seña que el testigo hace antes de responder; la escena la dibuja cada vez que cambia la clave. */
  const [gesto, setGesto] = useState<{ tipo: TipoGesto; clave: string; texto: string } | null>(null);
  const [mentorVisto, setMentorVisto] = useState<string | null>(null);
  /** Lo que se está escribiendo: orienta el mapa (a qué proposición apunta la pregunta, qué cubre el alegato). */
  const [borrador, setBorrador] = useState("");
  const zona = useZonaVisible();
  /** Con qué motor va a correr la audiencia, antes de la primera respuesta (así el rótulo no queda en suspenso). */
  /** La persona ya dijo lo suyo y la sala lo está resolviendo: no se le devuelve la palabra hasta terminar. */
  const [ocupado, setOcupado] = useState(false);

  const procesados = useRef(new Set<string>());
  const resolverVentana = useRef<((m: MotivoObjecion | null) => void) | null>(null);
  const reintento = useRef<(() => void) | null>(null);
  const precarga = useRef<{ idx: number; promesa: Promise<AlegatoLeido | null> } | null>(null);
  /** Mientras la sala está abierta. Al salir se cancelan los pedidos en curso y los flujos pendientes ya no tocan la sesión. */
  const abierta = useRef(true);
  const cancelar = useRef<AbortController | null>(null);
  useEffect(() => {
    const c = new AbortController();
    abierta.current = true;
    cancelar.current = c;
    return () => {
      abierta.current = false;
      c.abort();
      callar();
    };
  }, []);
  /** Pausa dramática que se corta si la persona salió de la sala. */
  const pausa = useCallback(async (ms: number) => {
    await esperar(ms);
    if (!abierta.current) throw new Cancelada("La sala se cerró.");
  }, []);


  /* ---------------- utilidades de estado ---------------- */

  const actual = useCallback(() => useStore.getState().sesiones[sesionId], [sesionId]);

  const actualizar = useCallback(
    (fn: (s: Sesion) => Sesion) => {
      const s = useStore.getState().sesiones[sesionId];
      if (!s || !abierta.current) return;
      useStore.getState().guardarSesion(fn(s));
    },
    [sesionId],
  );

  const actualizarEntrada = useCallback(
    (id: string, cambios: Partial<EntradaActa>) => actualizar((s) => ({ ...s, acta: s.acta.map((e) => (e.id === id ? { ...e, ...cambios } : e)) })),
    [actualizar],
  );

  const vozRef = useRef(ajustes.voz);
  useEffect(() => {
    vozRef.current = ajustes.voz;
    if (!ajustes.voz) callar();
  }, [ajustes.voz]);

  /** Con IA, el modelo dice qué hechos de la ficha quedaron dichos; esos toques van en la entrada desde el principio. */
  const toquesIA = useCallback(
    (idx: number, pregunta: string, respuesta: string, hechos?: Hechos): Partial<EntradaActa> => {
      const p = pasos[idx];
      return hechos && p?.kind === "examen" ? { toques: toquesRespuesta(caso, p, pregunta, respuesta, hechos) } : {};
    },
    [caso, pasos],
  );

  /** Lo que cada intervención le hace a la teoría del caso queda escrito en la misma entrada del acta (sin IA, por similitud). */
  const conToques = useCallback(
    (s: Sesion, e: EntradaActa): EntradaActa => {
      if (e.toques) return e;
      const p = pasos[e.paso];
      if (e.tipo === "respuesta" && p?.kind === "examen") {
        const pregunta = [...s.acta].reverse().find((x) => x.paso === e.paso && x.tipo === "pregunta");
        const toques = toquesRespuesta(caso, p, pregunta?.texto ?? "", e.texto);
        return toques.length ? { ...e, toques } : e;
      }
      if (e.tipo === "alegato" && e.hablante === s.parte && p?.kind === "alegato") {
        const toques = toquesAlegato(caso, s.parte, e.texto, p.momento, s.plan);
        return toques.length ? { ...e, toques } : e;
      }
      return e;
    },
    [caso, pasos],
  );

  const agregar = useCallback(
    (es: EntradaActa[], animar = true) => {
      actualizar((s) => ({ ...s, acta: [...s.acta, ...es.map((e) => conToques(s, e))] }));
      if (animar)
        setNuevas((prev) => {
          const n = new Set(prev);
          es.forEach((e) => n.add(e.id));
          return n;
        });
      if (vozRef.current && abierta.current) {
        for (const e of es) {
          if (e.hablante === "juez") hablar(e.texto, "juez");
          else if (e.hablante === "testigo") hablar(e.texto, "testigo");
          else if (e.hablante === parteRival) hablar(e.texto, "rival");
        }
      }
    },
    [actualizar, conToques, parteRival],
  );
  const decir = useCallback((e: EntradaActa) => agregar([e]), [agregar]);

  const ganarXp = useCallback(
    (cantidad: number, texto?: string, tono: Flotante["tono"] = "sol") => {
      if (cantidad) actualizar((s) => ({ ...s, medidores: { ...s.medidores, xp: s.medidores.xp + cantidad } }));
      const id = uid("f");
      setFlotantes((f) => [...f, { id, texto: texto ?? `+${cantidad} XP`, tono }]);
      setTimeout(() => setFlotantes((f) => f.filter((x) => x.id !== id)), 1300);
    },
    [actualizar],
  );

  /** Aplica el efecto y deja registrado por qué se movió la balanza. */
  const efecto = useCallback(
    (conviccion = 0, credibilidad = 0, motivo?: string) =>
      actualizar((s) => {
        const delta = Math.round(conviccion);
        const registro =
          delta && motivo ? [...(s.registro ?? []), { id: uid("m"), paso: s.pasoIdx, delta, texto: motivo }].slice(-60) : s.registro ?? [];
        return { ...s, medidores: aplicarEfecto(s.medidores, s.parte, conviccion, credibilidad), registro };
      }),
    [actualizar],
  );

  const stat = useCallback(
    (k: keyof Sesion["stats"], n = 1) => actualizar((s) => ({ ...s, stats: { ...s.stats, [k]: s.stats[k] + n } })),
    [actualizar],
  );

  const mentor = useCallback(
    (idx: number, texto: string | null | undefined) => {
      if (texto && actual().modo === "guiado") agregar([entrada(idx, "mentor", "Mentor", texto, "nota")]);
    },
    [actual, agregar],
  );

  /**
   * Antes de responder, el testigo puede delatar con un gesto que la pregunta tocó un punto sensible.
   * Si lo hace, la escena lo muestra y la sala espera un instante: la seña tiene que verse antes que la respuesta.
   */
  const senaDelTestigo = useCallback(
    async (idx: number, t: Testigo, tipo: "directo" | "contra", pregunta: string, despues: EstadoTestigo, admite: boolean): Promise<Gesto | null> => {
      // La clave es la pregunta que se está respondiendo: ya figura en el acta.
      const clave = actual().acta.filter((e) => e.paso === idx && e.tipo === "pregunta").at(-1)?.id ?? uid("g");
      const g = senaAntes({
        testigo: t,
        pregunta,
        tipo,
        antes: estadosRef.current[t.id] ?? estadoInicial(t),
        despues,
        admite,
        abogado: t.ofrecidoPor === actual().parte ? null : rival.nombre,
        clave,
      });
      if (!g) return null;
      setGesto({ tipo: g.tipo, clave, texto: g.texto });
      await pausa(g.tipo === "duda" ? 1500 : 1200);
      return g;
    },
    [actual, pausa, rival.nombre],
  );

  /** La primera seña de cada testigo, el mentor la explica (solo en modo guiado). */
  const explicarGesto = useCallback(
    (idx: number, t: Testigo, tipo: "directo" | "contra", g: Gesto | null, preguntaUsuario: boolean) => {
      // Solo la primera seña de cada examen (cada examen es un paso; sale del acta, así sobrevive a una recarga).
      if (!g || actual().acta.filter((e) => e.paso === idx && e.tipo === "respuesta" && e.gesto).length > 1) return;
      mentor(idx, consejoGesto(g, apellido(t.nombre), tipo, preguntaUsuario, esFemenina(t)));
    },
    [actual, mentor],
  );

  const avanzar = useCallback(() => {
    setContinuar(false);
    setIntencion(null);
    actualizar((s) => ({ ...s, pasoIdx: Math.min(pasos.length - 1, s.pasoIdx + 1), preguntasEnPaso: 0 }));
  }, [actualizar, pasos.length]);

  /* ---------------- llamadas al motor ---------------- */

  const contexto = useCallback(
    (idx?: number) => {
      const s = actual();
      const i = idx ?? s.pasoIdx;
      return {
        caso,
        parteUsuario: s.parte,
        rivalId: s.rivalId,
        juezId: s.juezId,
        modo: s.modo,
        paso: pasos[i],
        pasoIdx: i,
        acta: limpiar(s.acta, 80),
        patrones: patronesActivos(useStore.getState().patrones),
        forzarDemo: useStore.getState().ajustes.forzarDemo,
        catedra: contextoCatedra(cat, caso, s.rivalId, s.juezId),
      };
    },
    [actual, caso, pasos, cat],
  );

  const turno = useCallback(
    async <T,>(accion: string, extra: { texto?: string; numeroPregunta?: number; totalPreguntas?: number; oratoria?: string } = {}): Promise<T> => {
      const res = await fetch(ruta("/api/turno"), {
        method: "POST",
        signal: cancelar.current?.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion, ...contexto(), ...extra }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "No se pudo continuar la audiencia.");
      if (json.aviso) setAviso(`Se continuó sin IA: ${json.aviso}`);
      actualizar((x) => ({ ...x, motor: json.motor }));
      return json.datos as T;
    },
    [actualizar, contexto],
  );

  /** Alegato de la contraparte, recibido en vivo. */
  const leerAlegato = useCallback(
    async (idx: number, onTrozo?: (t: string) => void): Promise<AlegatoLeido> => {
      const res = await fetch(ruta("/api/alegato"), {
        method: "POST",
        signal: cancelar.current?.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contexto(idx)),
      });
      if (!res.ok || !res.body) throw new Error("No se pudo obtener el alegato de la contraparte.");
      const motor = res.headers.get("X-Motor") === "ia" ? "ia" : "demo";
      const ef = Number(res.headers.get("X-Efecto") ?? "-8");
      const lector = res.body.getReader();
      const dec = new TextDecoder();
      let texto = "";
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        texto += dec.decode(value, { stream: true });
        onTrozo?.(texto);
      }
      return { texto: texto.trim(), efecto: ef, motor };
    },
    [contexto],
  );

  const conManejo = useCallback((fn: () => Promise<void>) => {
    const correr = async (): Promise<void> => {
      setError(null);
      try {
        await fn();
      } catch (e) {
        // Se salió de la sala a mitad de un paso: no hay nada que mostrar ni reintentar.
        if (!abierta.current || e instanceof Cancelada) return;
        setEspera(null);
        setEnVivo(null);
        setError(e instanceof Error ? e.message : "Error inesperado.");
        reintento.current = () => void correr();
      }
    };
    return correr();
  }, []);

  /* ---------------- pasos de los NPC ---------------- */

  const introducirPaso = useCallback(
    (p: Paso, idx: number) => {
      const s = actual();
      if (s.acta.some((e) => e.paso === idx)) return;
      const es: EntradaActa[] = [];
      if (idx === 0 && s.tipo === "escena" && pasoEscena) {
        es.push(entrada(idx, "sistema", "", `Escena de práctica: ${nombreEscena(caso, pasoEscena, s.parte)}`, "nota"));
        if (p.kind === "alegato" && p.momento === "cierre")
          es.push(entrada(idx, "sistema", "", "Para este ejercicio, se considera producida la prueba del expediente.", "nota"));
      }
      if (p.kind === "examen") {
        es.push(entrada(idx, "sistema", "", describirPaso(caso, p), "nota"));
        es.push(entrada(idx, "juez", juez.nombre, textoLlamadoTestigo(caso, p), "nota"));
      } else if (p.kind === "alegato" || p.kind === "ultima_palabra" || p.kind === "veredicto") {
        es.push(entrada(idx, "sistema", "", p.kind === "veredicto" && s.tipo === "escena" ? "Devolución del tribunal" : describirPaso(caso, p), "nota"));
      }
      if (es.length) agregar(es);
    },
    [actual, agregar, caso, juez.nombre, pasoEscena],
  );

  /** Guarda en qué fase quedó la pregunta en curso; se llama en el mismo tick que lo que la produjo. */
  const marcarFase = useCallback(
    (fase: PreguntaPendiente["fase"], motivo: MotivoObjecion | null) =>
      actualizar((x) => (x.preguntaPendiente ? { ...x, preguntaPendiente: { ...x.preguntaPendiente, fase, motivo } } : x)),
    [actualizar],
  );

  /** Da por terminada la pregunta número k: cuenta y borra la pendiente juntas. */
  const cerrarPregunta = useCallback(
    (k: number) => actualizar((x) => ({ ...x, preguntasEnPaso: k, preguntaPendiente: undefined })),
    [actualizar],
  );

  const resolverObjecionPropia = useCallback(
    async (
      q: PreguntaRival,
      motivo: MotivoObjecion,
      idx: number,
      testigoId: string,
      tipo: "directo" | "contra",
      k: number,
      desde: "ventana" | "objecion" | "resolucion",
    ) => {
      const s = actual();
      const t = caso.testigos.find((x) => x.id === testigoId)!;
      // Las reglas de la cátedra deciden qué motivos proceden en cada examen.
      const procede = motivoProcede(cat, motivo, tipo);
      const haLugar = q.objetable && procede;
      const exacto = haLugar && q.motivo === motivo;
      const nombreMotivo = cat.motivos[motivo].nombre.toLowerCase();
      const explicacion = procede
        ? q.explicacion
        : !cat.motivos[motivo].activo
          ? `En este curso no se objeta por ${nombreMotivo}.`
          : motivo === "sugestiva"
            ? `En ${tipo === "contra" ? V.contraexamen : V.examenDirecto} las preguntas sugestivas están permitidas.`
            : `En ${tipo === "contra" ? V.contraexamen : V.examenDirecto} no procede la objeción por ${nombreMotivo}.`;
      if (desde === "ventana") {
        decir(
          entrada(idx, s.parte, perfil.nombre, `Objeción, Señoría: la pregunta es ${nombreMotivo}.`, "objecion", {
            motivo,
            calidad: exacto ? "brillante" : haLugar ? "buena" : "error",
            porque: exacto
              ? `Objeción exacta: ${explicacion}`
              : haLugar
                ? `La pregunta era objetable, pero por ${q.motivo ? cat.motivos[q.motivo].nombre.toLowerCase() : "otro motivo"}.`
                : `No correspondía objetar. ${explicacion}`,
          }),
        );
        marcarFase("objecion", motivo);
        await pausa(650);
      }
      if (desde !== "resolucion") {
        decir(entrada(idx, "juez", juez.nombre, textoResolucionObjecion(juez.id, haLugar, exacto || !haLugar, explicacion), "resolucion", { haLugar, motivo }));
        sonar("sello");
        if (haLugar) {
          const combo = s.medidores.combo + 1;
          actualizar((x) => ({ ...x, medidores: { ...x.medidores, combo } }));
          stat("objecionesAcertadas");
          efecto(3, exacto ? 4 : 1, "Objeción admitida: la pregunta no se respondió");
          ganarXp(exacto ? XP.objecionAcertada + (combo - 1) * 5 : 10, exacto ? undefined : "+10 XP · motivo parcial");
          sonar("acierto");
          useStore.getState().registrarEvento("objeciones");
        } else {
          actualizar((x) => ({ ...x, medidores: { ...x.medidores, combo: 0 } }));
          stat("objecionesErradas");
          efecto(-1, -5, "Objeción rechazada");
          ganarXp(0, "−5 credibilidad", "sello");
        }
        marcarFase("resolucion", motivo);
        await pausa(500);
      }
      if (haLugar) {
        decir(entrada(idx, parteRival, rival.nombre, "Retiro la pregunta, Señoría.", "nota"));
      } else {
        const g = await senaDelTestigo(idx, t, tipo, q.pregunta, q.estadoTestigo, Boolean(q.hechos?.admite.length));
        decir(entrada(idx, "testigo", t.nombre, q.respuesta, "respuesta", { ...toquesIA(idx, q.pregunta, q.respuesta, q.hechos), ...(g && { gesto: g }), estado: q.estadoTestigo }));
        efecto(q.efecto.conviccion, 0, `Contraparte: ${q.intencion.charAt(0).toLowerCase()}${q.intencion.slice(1)}`);
        setEstados((e) => ({ ...e, [t.id]: q.estadoTestigo }));
        explicarGesto(idx, t, tipo, g, false);
      }
      cerrarPregunta(k);
    },
    [actual, actualizar, caso.testigos, cat, cerrarPregunta, decir, efecto, explicarGesto, ganarXp, juez, marcarFase, parteRival, pausa, perfil.nombre, rival.nombre, senaDelTestigo, sonar, stat, toquesIA],
  );

  const ejecutarPasoNPC = useCallback(
    async (p: Paso, idx: number) => {
      // Cada paso mira primero el acta guardada: si la sala se recargó a mitad de camino,
      // retoma donde quedó en lugar de repetir la intervención y su efecto en la balanza.
      const yaDicho = (f: (e: EntradaActa) => boolean) => actual().acta.some((e) => e.paso === idx && f(e));
      if (p.kind === "apertura") {
        if (!yaDicho((e) => e.tipo === "apertura")) {
          setEspera({ quien: "juez", nombre: juez.nombre, accion: "ingresa a la sala…" });
          await pausa(900);
          sonar("martillo");
          setEspera(null);
          decir(entrada(idx, "juez", juez.nombre, textoApertura(caso, actual(), perfil.nombre), "apertura"));
        }
        await pausa(1400);
        avanzar();
        return;
      }
      if (p.kind === "alegato") {
        introducirPaso(p, idx);
        if (yaDicho((e) => e.tipo === "alegato" && e.hablante === p.parte)) {
          setContinuar(true);
          return;
        }
        let r: AlegatoLeido | null = null;
        if (precarga.current?.idx === idx) {
          setEspera({ quien: "rival", nombre: rival.nombre, accion: "se pone de pie para alegar…", ia: true });
          r = await precarga.current.promesa;
          precarga.current = null;
          setEspera(null);
          if (r) decir(entrada(idx, p.parte, rival.nombre, r.texto, "alegato", { citas: extraerCitas(r.texto, caso.normas, fuenteCitas) }));
        }
        if (!r) {
          setEspera({ quien: "rival", nombre: rival.nombre, accion: "se pone de pie para alegar…", ia: true });
          r = await leerAlegato(idx, (t) => {
            setEspera(null);
            setEnVivo({ nombre: rival.nombre, texto: t });
          });
          setEnVivo(null);
          setEspera(null);
          agregar([entrada(idx, p.parte, rival.nombre, r.texto, "alegato", { citas: extraerCitas(r.texto, caso.normas, fuenteCitas) })], false);
        }
        actualizar((x) => ({ ...x, motor: r!.motor }));
        efecto(r.efecto, 0, `Alegato de ${rival.nombre}`);
        setContinuar(true);
        return;
      }
      if (p.kind === "examen") {
        introducirPaso(p, idx);
        const t = caso.testigos.find((x) => x.id === p.testigoId)!;
        const total = cat.limites.preguntasRival[p.tipo];
        for (let k = actual().preguntasEnPaso + 1; k <= total; k++) {
          let pend = actual().preguntaPendiente;
          if (pend?.paso !== idx || pend.numero !== k) {
            setEspera({ quien: "rival", nombre: rival.nombre, accion: azar(["revisa el expediente…", "ordena sus notas…", "piensa la próxima pregunta…"]), ia: true });
            const nueva = await turno<PreguntaRival>("pregunta_rival", { numeroPregunta: k, totalPreguntas: total });
            setEspera(null);
            const pregunta = entrada(idx, p.examinador, rival.nombre, nueva.pregunta, "pregunta", { forma: formaPregunta(nueva.pregunta) });
            decir(pregunta);
            pend = { paso: idx, numero: k, q: nueva, preguntaId: pregunta.id, fase: "ventana" };
            const guardada = pend;
            actualizar((x) => ({ ...x, preguntaPendiente: guardada }));
          }
          const q = pend.q;
          let motivo = pend.motivo ?? null;
          if (pend.fase === "ventana") {
            // La intención se muestra después de decidir: antes adelantaría si la pregunta es objetable.
            setIntencion(null);
            const palabras = q.pregunta.split(/\s+/).length;
            const lectura = vozRef.current ? Math.max(1.5, palabras / 2.6) : 1.2;
            motivo = await new Promise<MotivoObjecion | null>((res) => {
              resolverVentana.current = res;
              setVentana({ q, lectura });
              setVista("acta");
            });
            if (!motivo) {
              // Solo cuenta como perdida si la cátedra admite ese motivo en este examen.
              if (q.objetable && q.motivo && motivoProcede(cat, q.motivo, p.tipo)) {
                stat("objecionesPerdidas");
                actualizar((x) => ({ ...x, medidores: { ...x.medidores, combo: 0 } }));
                actualizarEntrada(pend.preguntaId, { perdida: q.motivo, porque: q.explicacion });
              }
              marcarFase("sin_objecion", null);
            }
          }
          setIntencion(q.intencion);
          if (motivo) {
            await resolverObjecionPropia(q, motivo, idx, t.id, p.tipo, k, pend.fase === "sin_objecion" ? "ventana" : pend.fase);
          } else {
            setEspera({ quien: "testigo", nombre: t.nombre, accion: azar(["piensa la respuesta…", "duda un instante…", "mira al tribunal…"]) });
            await pausa(450);
            setEspera(null);
            const g = await senaDelTestigo(idx, t, p.tipo, q.pregunta, q.estadoTestigo, Boolean(q.hechos?.admite.length));
            decir(entrada(idx, "testigo", t.nombre, q.respuesta, "respuesta", { ...toquesIA(idx, q.pregunta, q.respuesta, q.hechos), ...(g && { gesto: g }), estado: q.estadoTestigo }));
            efecto(q.efecto.conviccion, 0, `Contraparte: ${q.intencion.charAt(0).toLowerCase()}${q.intencion.slice(1)}`);
            setEstados((e) => ({ ...e, [t.id]: q.estadoTestigo }));
            explicarGesto(idx, t, p.tipo, g, false);
            cerrarPregunta(k);
          }
          await pausa(700);
        }
        const sinMas = "No hay más preguntas, Señoría.";
        if (!yaDicho((e) => e.hablante === p.examinador && e.texto === sinMas)) decir(entrada(idx, p.examinador, rival.nombre, sinMas, "nota"));
        await pausa(900);
        avanzar();
        return;
      }
      if (p.kind === "ultima_palabra") {
        introducirPaso(p, idx);
        if (!yaDicho((e) => e.hablante === "testigo")) {
          await pausa(800);
          decir(entrada(idx, "testigo", caso.partes.B.nombre, textoUltimaPalabra(caso), "nota"));
        }
        await pausa(1600);
        avanzar();
        return;
      }
      if (p.kind === "veredicto") {
        introducirPaso(p, idx);
        // Si la sala se recargó mientras se leía la sentencia, se vuelve a deliberar y la nueva reemplaza a la anterior.
        if (yaDicho((e) => e.tipo === "veredicto")) actualizar((x) => ({ ...x, acta: x.acta.filter((e) => !(e.paso === idx && e.tipo === "veredicto")) }));
        setEspera({ quien: "juez", nombre: juez.nombre, accion: actual().tipo === "escena" ? "prepara su devolución…" : "delibera…", ia: true });
        const s = actual();
        const orales = s.acta.filter((e) => e.hablante === s.parte && e.oral).map((e) => e.oral!);
        const muletillasTotal = orales.reduce((a, o) => a + o.muletillas.length, 0);
        const excedidos = orales.filter((o) => o.segundos > o.limite).length;
        const res = await fetch(ruta("/api/evaluar"), {
          method: "POST",
          signal: cancelar.current?.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            caso,
            parteUsuario: s.parte,
            rivalId: s.rivalId,
            juezId: s.juezId,
            acta: limpiar(s.acta, 400),
            stats: { ...s.stats, muletillas: muletillasTotal, alegatosExcedidos: excedidos },
            conviccion: s.medidores.conviccion,
            credibilidad: s.medidores.credibilidad,
            forzarDemo: useStore.getState().ajustes.forzarDemo,
            catedra: contextoCatedra(cat, caso, s.rivalId, s.juezId),
            ...(pasoEscena ? { escena: nombreEscena(caso, pasoEscena, s.parte), dimensionesEscena: dimensionesDePaso(pasoEscena, s.parte) } : {}),
            ...(s.plan?.teoria ? { plan: s.plan } : {}),
            ...(orales.length ? { oratoria: orales.map(resumenOral).join(" | ") } : {}),
            ...(pasoEscena ? {} : { teoria: teoriaParaEvaluar(caso, s.parte, s.acta, s.plan) }),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error ?? "No se pudo obtener la resolución.");
        const ev = json.datos as Evaluacion;
        if (json.aviso) setAviso(`La resolución se escribió sin IA: ${json.aviso}`);
        actualizar((x) => ({ ...x, evaluacionMotor: json.motor === "ia" ? "ia" : "demo" }));
        setEspera(null);
        sonar("martillo");
        decir(entrada(idx, "juez", juez.nombre, ev.sentencia.texto, "veredicto"));
        await pausa(1200);
        useStore.getState().cerrarSesion(actual(), ev, caso);
        router.push(`/informe/${sesionId}`);
      }
    },
    [actual, actualizar, actualizarEntrada, agregar, avanzar, caso, cat, cerrarPregunta, decir, efecto, explicarGesto, fuenteCitas, introducirPaso, juez.nombre, leerAlegato, marcarFase, pasoEscena, pausa, perfil.nombre, resolverObjecionPropia, rival.nombre, router, senaDelTestigo, sesionId, sonar, stat, toquesIA, turno],
  );

  /* ---------------- motor de pasos ---------------- */

  useEffect(() => {
    if (!paso || sesion.finalizada) return;
    const idx = sesion.pasoIdx;
    // Se difiere un tick: el efecto solo agenda; el trabajo ocurre fuera del render.
    const t = setTimeout(() => {
      if (actorDe(paso) === sesion.parte) {
        introducirPaso(paso, idx);
        if (retomarTurnoPropio(paso, idx)) return;
        // Mientras la persona escribe su apertura, se prepara la de la contraparte.
        const sig = pasos[idx + 1];
        if (paso.kind === "alegato" && paso.momento === "apertura" && sig?.kind === "alegato" && sig.momento === "apertura" && !precarga.current) {
          precarga.current = { idx: idx + 1, promesa: leerAlegato(idx + 1).catch(() => null) };
        }
        return;
      }
      const clave = String(idx);
      if (procesados.current.has(clave)) return;
      procesados.current.add(clave);
      void conManejo(() => ejecutarPasoNPC(paso, idx));
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion.pasoIdx]);

  useEffect(() => {
    if (!continuar) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !esControl(e.target)) {
        e.preventDefault();
        avanzar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [continuar, avanzar]);

  /* ---------------- acciones de la persona usuaria ---------------- */

  /**
   * Evalúa una pregunta propia que ya está en el acta. Si la sala se recargó mientras se mostraba
   * la objeción o la resolución, retoma desde ahí sin repetirlas.
   */
  const evaluarPregunta = async (idx: number, preguntaId: string, texto: string) => {
    setOcupado(true);
    try {
      await resolverPregunta(idx, preguntaId, texto);
    } finally {
      setOcupado(false);
    }
  };

  const resolverPregunta = async (idx: number, preguntaId: string, texto: string) => {
    const p = pasos[idx] as Examen;
    const t = caso.testigos.find((x) => x.id === p.testigoId)!;
    const guardada = actual().respuestaPendiente;
    let r: RespuestaPreguntaUsuario;
    let desde: "nueva" | RespuestaPendiente["fase"] = "nueva";
    if (guardada?.paso === idx && guardada.preguntaId === preguntaId) {
      r = guardada.r;
      desde = guardada.fase;
    } else {
      setEspera({ quien: "testigo", nombre: t.nombre, accion: azar(["piensa la respuesta…", "escucha la pregunta…", "mira al tribunal…"]), ia: true });
      r = await turno<RespuestaPreguntaUsuario>("pregunta_usuario", { texto });
      setEspera(null);
    }
    if (r.objecion && desde === "nueva") {
      decir(entrada(idx, parteRival, rival.nombre, r.objecion.fundamento, "objecion", { motivo: r.objecion.motivo }));
      actualizar((s) => ({ ...s, respuestaPendiente: { paso: idx, preguntaId, r, fase: "objecion" } }));
      await pausa(650);
    }
    if (r.objecion && r.resolucion && desde !== "resolucion") {
      decir(entrada(idx, "juez", juez.nombre, r.resolucion.texto, "resolucion", { haLugar: r.resolucion.haLugar, motivo: r.objecion.motivo }));
      sonar("sello");
      if (r.resolucion.haLugar) stat("objecionesRecibidasHaLugar");
      actualizar((s) => ({ ...s, respuestaPendiente: { paso: idx, preguntaId, r, fase: "resolucion" } }));
      await pausa(400);
    }
    let g: Gesto | null = null;
    if (r.respuesta) {
      g = await senaDelTestigo(idx, t, p.tipo, texto, r.estadoTestigo, Boolean(r.hechos?.admite.length));
      decir(entrada(idx, "testigo", t.nombre, r.respuesta, "respuesta", { ...toquesIA(idx, texto, r.respuesta, r.hechos), ...(g && { gesto: g }), estado: r.estadoTestigo }));
    }
    actualizarEntrada(preguntaId, { calidad: r.calidad, porque: r.porque });
    efecto(r.efecto.conviccion, r.efecto.credibilidad, r.porque);
    setEstados((e) => ({ ...e, [t.id]: r.estadoTestigo }));
    if (r.calidad === "brillante") ganarXp(8, "+8 XP · brillante");
    else if (r.calidad === "buena") ganarXp(4);
    mentor(idx, r.mentor);
    // La seña va después del consejo de la pregunta: es lo nuevo que hay que mirar.
    explicarGesto(idx, t, p.tipo, g, true);
    const hechas = actual().preguntasEnPaso + 1;
    actualizar((s) => ({ ...s, preguntasEnPaso: hechas, respuestaPendiente: undefined }));
    if (hechas >= cat.limites.preguntas[p.tipo]) {
      decir(entrada(idx, "sistema", "", "Llegaste al máximo de preguntas para este examen.", "nota"));
      await pausa(600);
      terminarExamen(idx);
    }
  };

  const enviarPregunta = (texto: string) => {
    const p = paso as Examen;
    const idx = actual().pasoIdx;
    const forma = formaPregunta(texto);
    const pregunta = entrada(idx, sesion.parte, perfil.nombre, texto, "pregunta", { forma });
    decir(pregunta);
    stat("preguntasUsuario");
    if (p.tipo === "directo" && forma === "sugestiva") stat("sugestivasEnDirecto");
    if (p.tipo === "contra" && forma === "abierta") stat("abiertasEnContra");
    if (forma === "compuesta") stat("compuestas");
    // Reintentar repite solo la evaluación: la pregunta ya quedó dicha.
    return conManejo(() => evaluarPregunta(idx, pregunta.id, texto));
  };

  /** Cierra el examen en curso. Con `idx`, solo si la audiencia sigue en ese paso (un cierre atrasado no saltea el siguiente). */
  const terminarExamen = (idx = actual().pasoIdx) => {
    const s = actual();
    const p = pasos[idx];
    if (s.pasoIdx !== idx || p?.kind !== "examen") return;
    decir(entrada(idx, s.parte, perfil.nombre, "Sin más preguntas, Señoría.", "nota"));
    const propias = s.acta.filter((e) => e.paso === idx && e.tipo === "pregunta" && e.hablante === s.parte);
    if (p.tipo === "directo" && propias.length >= 3 && !propias.some((e) => e.forma === "sugestiva")) {
      useStore.getState().otorgar("examen_limpio");
      useStore.getState().registrarEvento("directo_limpio");
    }
    avanzar();
  };

  /** Evalúa un alegato propio que ya está en el acta. */
  const evaluarAlegato = async (idx: number, alegatoId: string, texto: string, oral?: MetricasOrales) => {
    setOcupado(true);
    try {
      await resolverAlegato(idx, alegatoId, texto, oral);
    } finally {
      setOcupado(false);
    }
  };

  const resolverAlegato = async (idx: number, alegatoId: string, texto: string, oral?: MetricasOrales) => {
    setEspera({ quien: "juez", nombre: juez.nombre, accion: "toma nota…", ia: true });
    const oratoria = oral ? `${resumenOral(oral)}${oral.segundos > oral.limite ? ". Excedió el tiempo asignado" : ""}` : undefined;
    const r = await turno<AlegatoUsuario>("alegato_usuario", { texto, oratoria });
    setEspera(null);
    const pa = pasos[idx];
    // Con IA, las proposiciones que sostiene el alegato las decide el modelo y reemplazan la estimación por similitud.
    const toques = r.proposiciones && pa?.kind === "alegato" ? { toques: toquesDeAlegato(actual().parte, r.proposiciones, pa.momento) } : {};
    actualizarEntrada(alegatoId, { calidad: r.calidad, porque: r.porque, ...toques });
    if (r.observacion) decir(entrada(idx, "juez", juez.nombre, r.observacion, "nota"));
    efecto(r.efecto.conviccion, r.efecto.credibilidad, r.porque);
    if (r.calidad === "brillante") ganarXp(15, "+15 XP · brillante");
    mentor(idx, r.mentor);
    await pausa(500);
    if (actual().pasoIdx === idx) avanzar();
  };

  const enviarAlegato = (texto: string, meta: MetaEnvio) => {
    const p = paso as Extract<Paso, { kind: "alegato" }>;
    const idx = actual().pasoIdx;
    const citas = extraerCitas(texto, caso.normas, fuenteCitas);
    const ok = citas.filter((c) => c.estado === "verificada").length;
    const fuera = citas.filter((c) => c.estado === "fuera_de_base").length;
    const oral = medir(texto, cat.limites.tiempoAlegato[p.momento], meta.segundosHablados);
    const alegato = entrada(idx, sesion.parte, perfil.nombre, texto, "alegato", { citas, oral });
    decir(alegato);
    if (ok) stat("citasVerificadas", ok);
    if (fuera) stat("citasFueraDeBase", fuera);
    ganarXp(XP.alegato + XP.citaVerificada * Math.min(ok, 4));
    // Reintentar repite solo la evaluación: el alegato ya quedó dicho y su experiencia, sumada.
    return conManejo(() => evaluarAlegato(idx, alegato.id, texto, oral));
  };

  /**
   * Si la sala se recargó mientras el tribunal evaluaba lo que dijo la persona, termina esa evaluación
   * en lugar de volver a pedirle el alegato o la pregunta. Devuelve si había algo para retomar.
   */
  const retomarTurnoPropio = (p: Paso, idx: number): boolean => {
    const s = actual();
    const propias = s.acta.filter((e) => e.paso === idx && e.hablante === s.parte);
    if (p.kind === "alegato") {
      const a = propias.find((e) => e.tipo === "alegato");
      if (!a) return false;
      if (a.calidad) avanzar();
      else void conManejo(() => evaluarAlegato(idx, a.id, a.texto, a.oral));
      return true;
    }
    if (p.kind === "examen") {
      const ultima = propias.filter((e) => e.tipo === "pregunta").at(-1);
      if (ultima && !ultima.calidad) {
        void conManejo(() => evaluarPregunta(idx, ultima.id, ultima.texto));
        return true;
      }
      if (s.preguntasEnPaso >= cat.limites.preguntas[p.tipo]) {
        terminarExamen(idx);
        return true;
      }
    }
    return false;
  };

  /* ---------------- render ---------------- */

  const actor = paso ? actorDe(paso) : null;
  const turnoPropio = actor === sesion.parte && !espera && !ventana && !error && !enVivo && !ocupado;
  const examen = paso?.kind === "examen" ? paso : null;
  const etapaActual = paso ? etapaDe(paso) : "resolucion";
  const listaEtapas = escena ? [] : etapas(caso);
  const idxEtapa = listaEtapas.findIndex((e) => e.id === etapaActual);
  const motorPrevisto = ajustes.forzarDemo ? "demo" : estadoIA ? (estadoIA.ia ? "ia" : "demo") : null;
  const motor = sesion.motor ?? motorPrevisto;
  const nombreEtapa = escena && pasoEscena ? nombreEscena(caso, pasoEscena, sesion.parte) : etapas(caso).find((e) => e.id === etapaActual)?.nombre ?? "";
  const testigo = examen ? caso.testigos.find((t) => t.id === examen.testigoId) ?? null : null;
  const estadoTestigo = testigo ? estados[testigo.id] ?? estadoInicial(testigo) : null;
  // La última respuesta del testigo, mientras es nueva: la escena le mueve la boca.
  const ultimaRespuesta = testigo ? sesion.acta.filter((e) => e.hablante === "testigo" && e.tipo === "respuesta").at(-1) : undefined;
  const respuestaNueva = ultimaRespuesta && nuevas.has(ultimaRespuesta.id) ? { id: ultimaRespuesta.id, texto: ultimaRespuesta.texto } : null;
  // La acotación del último gesto, hasta la pregunta siguiente (y mientras el testigo lo hace, antes de responder).
  const ultimoIntercambio = examen ? sesion.acta.filter((e) => e.paso === sesion.pasoIdx && (e.tipo === "pregunta" || e.tipo === "respuesta")).at(-1) : undefined;
  const acotacion =
    ultimoIntercambio?.tipo === "respuesta" && ultimoIntercambio.gesto
      ? { clave: ultimoIntercambio.id, texto: ultimoIntercambio.gesto.texto }
      : ultimoIntercambio?.tipo === "pregunta" && gesto?.clave === ultimoIntercambio.id
        ? { clave: ultimoIntercambio.id, texto: gesto.texto }
        : null;
  const guiado = sesion.modo === "guiado";
  const notasMentor = ajustes.mentorSilencioso || !guiado ? [] : sesion.acta.filter((e) => e.hablante === "mentor");
  const ultimaMentor = notasMentor.at(-1);
  const preguntasHechas = sesion.acta.filter((e) => e.tipo === "pregunta" && e.hablante === sesion.parte).map((e) => e.texto.trim());
  const c = conviccionPropia(sesion);
  const limitePreguntas = examen ? cat.limites.preguntas[examen.tipo] : 0;

  // La teoría del caso, recalculada desde el acta.
  const mapa = useMemo(() => estadoTeoria(caso, sesion.parte, sesion.acta, sesion.plan), [caso, sesion.parte, sesion.acta, sesion.plan]);

  /** Pista de la IA para la próxima pregunta: solo en modo guiado, con IA y hasta MAX_PISTAS por audiencia. */
  const pedirPista = async (): Promise<Pista> => {
    const s = actual();
    const p = pasos[s.pasoIdx];
    if (p?.kind !== "examen") throw new Error("La pista es para tu turno de preguntas.");
    const res = await fetch(ruta("/api/pista"), {
      method: "POST",
      signal: cancelar.current?.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...contexto(),
        plan: (s.plan?.preguntas[p.testigoId] ?? []).filter((q) => !preguntasHechas.includes(q.trim())),
        proposiciones: mapa.map((e) => ({ numero: e.numero, texto: e.texto.slice(0, 600), estado: e.estado })),
        preguntasHechas: s.preguntasEnPaso,
        restantes: Math.max(0, limitePreguntas - s.preguntasEnPaso),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "No se pudo pedir la pista.");
    actualizar((x) => ({ ...x, pistas: (x.pistas ?? 0) + 1 }));
    return json as Pista;
  };
  const pistaIA =
    guiado && motor === "ia" && !ajustes.forzarDemo
      ? { restantes: Math.max(0, MAX_PISTAS - (sesion.pistas ?? 0)), pedir: pedirPista, modelo: estadoIA?.modelo ?? null }
      : undefined;
  const ultimas = new Set(sesion.acta.slice(-3).map((e) => e.id));
  const recientes = new Set(mapa.filter((e) => e.historia.length && ultimas.has(e.historia.at(-1)!.entradaId)).map((e) => e.p.id));
  const pendientesTestigo = examen
    ? mapa.flatMap((e) => e.fuentes.filter((x) => x.f.testigo === examen.testigoId && x.estado === "pendiente").map((x) => ({ numero: e.numero, dato: x.f.dato })))
    : [];
  const apuntada = turnoPropio && examen && borrador ? apuntaA(caso, sesion.parte, examen, borrador, sesion.plan)?.numero ?? null : null;
  const cubiertas =
    turnoPropio && paso?.kind === "alegato" && guiado
      ? new Set(toquesAlegato(caso, sesion.parte, borrador, paso.momento, sesion.plan).map((t) => t.prop))
      : null;
  const objetivos = guiado && examen && examen.examinador === sesion.parte ? objetivosDelExamen(caso, sesion.parte, examen, mapa, sesion.acta) : [];
  // La pista repite lo que ya dicen los objetivos de arriba: aparece si no se ven, o después de tres preguntas sin que surja el dato.
  const preguntasPropias = examen ? sesion.acta.filter((e) => e.paso === sesion.pasoIdx && e.hablante === sesion.parte && e.tipo === "pregunta").length : 0;
  const pista =
    guiado && !ajustes.mentorSilencioso && turnoPropio && examen && (objetivos.length === 0 || preguntasPropias >= 3) ? pistaDelExamen(caso, sesion.parte, examen, mapa) : null;
  const viene = paso ? loQueViene(caso, sesion.parte, pasos, sesion.pasoIdx, mapa, rival.nombre) : null;

  // Cuando una proposición cambia de estado: un sonido breve y un aviso para lectores de pantalla (al cargar, nada).
  const firmaMapa = mapa.map((e) => `${e.p.id}:${e.estado}`).join("|");
  const estadosPrevios = useRef<string | null>(null);
  const [anuncio, setAnuncio] = useState("");
  useEffect(() => {
    const previo = new Map((estadosPrevios.current ?? firmaMapa).split("|").map((x) => x.split(":") as [string, string]));
    estadosPrevios.current = firmaMapa;
    const cambios = mapa.filter((e) => previo.get(e.p.id) !== e.estado);
    if (!cambios.length) return;
    if (cambios.some((e) => e.estado === "caida")) sonar("error");
    else if (cambios.some((e) => e.estado === "acreditada")) sonar("acierto");
    setAnuncio(cambios.map((e) => `Proposición ${e.numero}: ${NOMBRE_ESTADO[e.estado]}.`).join(" "));
    // Solo importa la firma: el mapa se recalcula en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firmaMapa]);

  const pie = (
    <>
      {enVivo && <EnVivo nombre={enVivo.nombre} texto={enVivo.texto} propio={false} />}
      {espera && <Pensando nombre={espera.nombre} accion={espera.accion} rol={rolDeActivo(espera.quien)} ia={Boolean(espera.ia) && motor === "ia"} />}
    </>
  );

  const pendienteEnSala = vista !== "acta" && (turnoPropio || continuar || ventana !== null);
  const cajon = vista === "expediente" || vista === "tablero";
  const refCajon = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!cajon) return;
    if (window.matchMedia("(min-width: 1024px)").matches) refCajon.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVista("acta");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cajon]);

  const tituloPaso =
    paso?.kind === "examen" && testigo
      ? `${mayuscula(paso.tipo === "directo" ? V.examenDirecto : V.contraexamen)} de ${testigo.nombre}`
      : paso
        ? describirPaso(caso, paso).replace(/ · .*$/, "")
        : "";

  return (
    <div className="flex h-dvh flex-col" style={zona.estilo}>
      <header className="flex items-center gap-2 border-b border-linea bg-tinta-hondo px-3 py-2 sm:gap-4 sm:px-6 sm:py-3">
        <Link href="/casos" className="tactil rounded-lg p-2 text-niebla hover:bg-pizarra-claro hover:text-papel" aria-label="Salir de la sala (la audiencia queda guardada)" title="Salir (se guarda)">
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-2 font-maquina text-[12px] text-niebla">
            <Solapa fuero={caso.fuero} />
            <span className="truncate">
              {mayuscula(V.fuero)} {FUEROS[caso.fuero].nombre.toLowerCase()}
              {/* Con las etapas a la vista, la actual no se repite acá. */}
              <span className={cx(listaEtapas.length > 0 && !zona.bajo && "lg:hidden")}> · {nombreEtapa}</span>
            </span>
            {escena && <span className="shrink-0 rounded bg-sol/15 px-1.5 py-0.5 font-sans text-[11px] font-medium text-sol-tinta">Escena</span>}
          </p>
          {/* Con las etapas y los controles a la vista, un título largo baja a una segunda línea en vez de cortarse. */}
          <h1 className="line-clamp-2 text-[16px] leading-tight font-extrabold ancho sm:text-[18px]" title={caso.titulo}>
            {caso.titulo}
          </h1>
        </div>
        {listaEtapas.length > 0 && (
          // Las etapas, compactas: solo la actual lleva nombre, así el título del caso no se corta.
          <ol className={cx("hidden shrink-0 items-center text-[12.5px]", !zona.bajo && "lg:flex")} aria-label="Etapas de la audiencia">
            {listaEtapas.map((e, i) => {
              const actual = i === idxEtapa;
              const hecha = i < idxEtapa;
              return (
                <li key={e.id} aria-current={actual ? "step" : undefined} title={e.nombre} className="flex items-center">
                  {i > 0 && <span className={cx("h-px w-2.5 xl:w-2", hecha || actual ? "bg-celeste/50" : "bg-linea")} aria-hidden />}
                  <span className={cx("flex items-center gap-1.5 rounded-full", actual && "bg-noche py-1 pr-3 pl-1 font-semibold text-white")}>
                    <span
                      className={cx(
                        "grid size-[22px] place-items-center rounded-full font-maquina text-[11px] font-bold",
                        actual ? "bg-white/15" : hecha ? "bg-celeste-tenue text-celeste-claro" : "border border-linea text-niebla",
                      )}
                      aria-hidden
                    >
                      {hecha ? <Check size={12} strokeWidth={3} /> : i + 1}
                    </span>
                    {actual ? (
                      <span className="whitespace-nowrap">{e.nombre}</span>
                    ) : (
                      <>
                        {/* En pantallas anchas, cada etapa con su nombre corto: un número solo no dice nada. */}
                        <span className="hidden whitespace-nowrap pr-1 text-[12px] text-niebla xl:inline" aria-hidden>
                          {ETAPA_CORTA[e.id] ?? e.nombre.split(" ")[0]}
                        </span>
                        <span className="sr-only">
                          {e.nombre}
                          {hecha ? " (terminada)" : ""}
                        </span>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <div
          className="relative flex flex-col items-center px-1 md:flex-row md:items-baseline md:gap-1.5"
          aria-label={`Convicción del tribunal: ${c > 0 ? "+" : ""}${c}`}
          title="Hacia dónde se inclina el tribunal con lo visto hasta ahora: positivo, a tu favor; negativo, en contra."
        >
          <span className="hidden text-[12.5px] text-niebla md:inline">Convicción</span>
          <span className={cx("cifra text-[21px] leading-none font-extrabold md:text-[24px]", c > 0 ? "text-celeste" : c < 0 ? "text-sello" : "text-niebla")}>
            {c > 0 ? "+" : ""}
            {c}
          </span>
          {/* En el celular no entra la frase: el número lleva debajo qué mide. */}
          <span className="mt-0.5 text-[10px] leading-none text-niebla md:hidden" aria-hidden>
            convicción
          </span>
          <span className="hidden text-[12.5px] text-niebla md:inline">{c > 0 ? "a tu favor" : c < 0 ? "en contra" : segun("pareja", "neutral")}</span>
          <Flotantes flotantes={flotantes} />
        </div>
        <div className="flex items-center">
          {(
            [
              ["expediente", "Expediente", BookOpen],
              ["tablero", "Tablero", Gauge],
            ] as const
          ).map(([id, nombre, Icono]) => (
            <button
              key={id}
              type="button"
              onClick={() => setVista(vista === id ? "acta" : id)}
              aria-pressed={vista === id}
              title={nombre}
              aria-label={nombre}
              className={cx("hidden items-center gap-1.5 rounded-lg p-2 text-[13px] hover:bg-pizarra-claro hover:text-papel lg:flex", vista === id ? "bg-pizarra-claro text-papel" : "text-niebla")}
            >
              <Icono size={18} />
              <span className="hidden 2xl:inline">{nombre}</span>
            </button>
          ))}
          <BotonLitigIA />
          <MenuAjustes guiado={guiado} />
          {motor === "demo" && (
            <span className="ml-1 hidden rounded-full bg-sol/12 px-2.5 py-1 text-[11px] font-medium text-sol-tinta md:inline" title="Motor de demostración sin IA">
              Modo demo
            </span>
          )}
          {motor === "ia" && (
            <SelloIA
              className="ml-1"
              texto={
                <>
                  <span className="sm:hidden">IA</span>
                  <span className="hidden sm:inline">IA en vivo</span>
                </>
              }
              titulo={`Testigos, contraparte y tribunal interpretados en tiempo real por ${estadoIA?.modelo ?? "Claude"}`}
            />
          )}
        </div>
      </header>

      <div className={cx("flex border-b border-linea bg-tinta-hondo lg:hidden", zona.teclado && "hidden")} role="tablist" aria-label="Paneles de la sala">
        {(
          [
            ["acta", "Sala", MessagesSquare],
            ["teoria", "Teoría", Network],
            ["expediente", "Expediente", BookOpen],
            ["tablero", "Tablero", Gauge],
          ] as const
        ).map(([id, nombre, Icono]) => (
          <button
            key={id}
            role="tab"
            aria-selected={vista === id}
            onClick={() => setVista(id)}
            className={cx(
              "relative flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-[13px]",
              vista === id ? "border-celeste font-semibold text-papel" : "border-transparent text-niebla",
            )}
          >
            <Icono size={15} /> {nombre}
            {id === "acta" && pendienteEnSala && <span className="size-2 animate-latido rounded-full bg-celeste" aria-label={ventana ? "Podés objetar" : "Es tu turno"} />}
            {id === "teoria" && recientes.size > 0 && vista !== "teoria" && <span className="size-2 rounded-full bg-fragil" aria-label="La teoría del caso cambió" />}
          </button>
        ))}
      </div>

      {/* En pantallas grandes, la sala (acta y turno) ocupa la columna principal y el mapa la acompaña al costado. */}
      <div className="relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(360px,42%)] 2xl:grid-cols-[minmax(0,1fr)_minmax(460px,38%)]">
        {/* En la sala: lo que se dice, la objeción y tu turno. */}
        <p className="sr-only" aria-live="polite">
          {anuncio}
        </p>
        <section aria-label="En la sala" className={cx("min-h-0 min-w-0 flex-col border-linea bg-tinta-hondo lg:border-r", vista === "acta" || cajon ? "flex" : "hidden lg:flex", cajon && "max-lg:hidden")}>
          {testigo && estadoTestigo ? (
            // El estrado: el testigo dibujado, cómo está y el gesto que acaba de hacer.
            <div className={cx("flex items-stretch gap-3 border-b border-linea/70 px-3 py-2 sm:gap-4 sm:px-6", zona.teclado && "max-lg:hidden")}>
              <div className="h-[80px] w-[120px] shrink-0 overflow-hidden rounded-lg border border-linea sm:h-[104px] sm:w-[156px] xl:h-[120px] xl:w-[180px]">
                <EscenaTestigo
                  testigo={testigo}
                  estado={estadoTestigo}
                  gesto={gesto}
                  mira={actor === sesion.parte ? 1 : -1}
                  ladoPropio={testigo.ofrecidoPor === sesion.parte ? 1 : -1}
                  respuesta={respuestaNueva}
                  voz={ajustes.voz}
                  etiqueta={`${testigo.nombre} en el estrado, ${rotuloEstado(estadoTestigo, testigo)}`}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="truncate text-[14.5px] font-bold">{tituloPaso}</h2>
                  {actor === sesion.parte && (
                    <span className="shrink-0 text-[12.5px] text-niebla tabular-nums">
                      <span className="sm:hidden">
                        {Math.min(sesion.preguntasEnPaso + 1, limitePreguntas)}/{limitePreguntas}
                      </span>
                      <span className="hidden sm:inline">
                        pregunta {Math.min(sesion.preguntasEnPaso + 1, limitePreguntas)} de {limitePreguntas}
                      </span>
                    </span>
                  )}
                </div>
                <p className="flex min-w-0 items-center gap-2 text-[12px] text-niebla">
                  <span className="truncate">{testigo.ocupacion}</span>
                  <span className={cx("shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium", TONO_ESTADO[estadoTestigo])}>{rotuloEstado(estadoTestigo, testigo)}</span>
                </p>
                <AnimatePresence mode="wait">
                  {acotacion && (
                    <motion.p
                      key={acotacion.clave}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="line-clamp-2 text-[12.5px] leading-snug text-papel/80 italic"
                    >
                      {acotacion.texto}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className={cx("flex items-baseline justify-between gap-3 border-b border-linea/70 px-4 py-2.5 sm:px-6", zona.teclado && "max-lg:hidden")}>
              <div className="min-w-0">
                <h2 className="truncate text-[14.5px] font-bold">{tituloPaso}</h2>
              </div>
            </div>
          )}

          {/* Modo guiado: lo que tu teoría necesita de este testigo, y lo que ya conseguiste. */}
          {objetivos.length > 0 && testigo && (
            <div className={cx("border-b border-linea/70 px-4 py-2 sm:px-6", zona.teclado && "max-lg:hidden")}>
              <p className="text-[11.5px] font-semibold text-niebla">
                {examen?.tipo === "directo" ? `Lo que tu teoría necesita que cuente ${apellido(testigo.nombre)}` : `Lo que te sirve que admita ${apellido(testigo.nombre)}`}
                <span className="ml-1.5 font-normal tabular-nums">
                  {objetivos.filter((o) => o.logrado).length} de {objetivos.length}
                </span>
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {objetivos.map((o) => (
                  <li
                    key={o.dato}
                    className={cx(
                      "flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] leading-tight transition-colors duration-500",
                      o.logrado ? "bg-celeste-tenue text-celeste-claro" : "border border-dashed border-pendiente text-niebla",
                    )}
                  >
                    {o.logrado && <Check size={12} className="shrink-0" aria-label="logrado" />}
                    <span className="truncate">{o.dato}</span>
                    <span className="shrink-0 font-maquina text-[10.5px] font-bold">
                      {o.numeros.length ? o.numeros.map((n) => `P${n}`).join(" ") : "contraria"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="min-h-0 flex-1">
            <Acta entradas={sesion.acta} parteUsuario={sesion.parte} nuevas={nuevas} modo={sesion.modo} pie={pie} caso={caso} />
          </div>

          {(aviso || error) && (
            <div className="mx-4 mb-2 flex items-center justify-between gap-3 rounded-xl border border-fragil-borde bg-fragil-tenue px-4 py-2 text-sm text-fragil-texto sm:mx-6">
              <span>{error ?? aviso}</span>
              {error ? (
                <Boton variante="secundario" className="px-3 py-1 text-xs" onClick={() => reintento.current?.()}>
                  Reintentar
                </Boton>
              ) : (
                <button className="tactil text-xs hover:text-papel" onClick={() => setAviso(null)}>
                  Cerrar
                </button>
              )}
            </div>
          )}

          {/* Una sola nota a la vez: la del mentor, o qué le falta a tu teoría en este examen. */}
          <AnimatePresence mode="popLayout">
            {ultimaMentor && ultimaMentor.paso === sesion.pasoIdx && mentorVisto !== ultimaMentor.id ? (
              <motion.div
                key={ultimaMentor.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="mx-4 mb-2 flex items-start gap-2.5 rounded-xl border border-fragil-borde bg-fragil-tenue px-3.5 py-2.5 text-[13.5px] leading-snug text-fragil-texto sm:mx-6"
              >
                <Lightbulb size={15} className="mt-0.5 shrink-0 text-sol" aria-hidden />
                <p className="flex-1">
                  <ConGlosario texto={ultimaMentor.texto} />
                </p>
                <button onClick={() => setMentorVisto(ultimaMentor.id)} aria-label="Cerrar nota del mentor" className="tactil -m-1 p-1 hover:text-papel">
                  <X size={14} />
                </button>
              </motion.div>
            ) : pista ? (
              <motion.div
                key={pista.texto}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="mx-4 mb-2 flex items-start gap-2.5 rounded-xl border border-fragil-borde bg-fragil-tenue px-3.5 py-2.5 text-[13.5px] leading-snug text-fragil-texto sm:mx-6"
              >
                <Network size={15} className="mt-0.5 shrink-0 text-sol" aria-hidden />
                <p className="flex-1">{pista.texto}</p>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {intencion && guiado && !turnoPropio && (
            <p className="mx-4 mb-2 text-[12.5px] leading-snug text-niebla sm:mx-6">
              <span className="font-semibold text-sello-claro">Qué buscaba la contraparte: </span>
              {intencion}
            </p>
          )}

          {ventana && examen && (
            <div className="px-4 pb-4 sm:px-6">
              <VentanaObjecion
                key={ventana.q.pregunta}
                tipoExamen={examen.tipo}
                segundos={guiado ? 10 : 5}
                lectura={ventana.lectura}
                onObjetar={(m) => {
                  setVentana(null);
                  resolverVentana.current?.(m);
                }}
                onDejar={() => {
                  setVentana(null);
                  resolverVentana.current?.(null);
                }}
              />
            </div>
          )}

          {continuar && (
            <div className="border-t border-linea px-4 py-3 sm:px-6">
              <div className="flex justify-end">
                <Boton onClick={avanzar} className="px-6">
                  Continuar <span className="solo-teclado text-xs opacity-70">(Enter)</span>
                </Boton>
              </div>
            </div>
          )}

          {turnoPropio && examen && (
            <Compositor
              key={`p${sesion.pasoIdx}`}
              tipo="pregunta"
              tipoExamen={examen.tipo}
              caso={caso}
              guiado={guiado}
              deshabilitado={false}
              restantes={limitePreguntas - sesion.preguntasEnPaso}
              plan={sesion.plan?.preguntas[examen.testigoId] ?? []}
              usadas={preguntasHechas}
              oral={Boolean(ajustes.modoOral)}
              compacto={zona.bajo}
              apunta={apuntada ? `Apunta a la proposición ${apuntada}` : null}
              onCambio={setBorrador}
              onCambiarOral={(v) => setAjustes({ modoOral: v })}
              onEnviar={(t) => void enviarPregunta(t)}
              onTerminar={() => terminarExamen()}
              pendientes={pendientesTestigo}
              pista={pistaIA}
            />
          )}
          {turnoPropio && paso?.kind === "alegato" && (
            <Compositor
              key={`a${sesion.pasoIdx}`}
              tipo="alegato"
              caso={caso}
              guiado={guiado}
              deshabilitado={false}
              momento={paso.momento}
              limiteSegundos={cat.limites.tiempoAlegato[paso.momento]}
              oral={Boolean(ajustes.modoOral)}
              compacto={zona.bajo}
              proposiciones={cubiertas ? mapa.map((e) => ({ numero: e.numero, ok: cubiertas.has(e.p.id) })) : undefined}
              onCambio={setBorrador}
              onCambiarOral={(v) => setAjustes({ modoOral: v })}
              onEnviar={(t, meta) => void enviarAlegato(t, meta)}
            />
          )}
        </section>

        {/* Tu teoría del caso: el mapa vivo. */}
        <section
          aria-label="Tu teoría del caso"
          className={cx("min-h-0 min-w-0 flex-col", vista === "teoria" ? "flex" : "hidden lg:flex", zona.teclado && "max-lg:hidden")}
        >
          {/* `relative`: así los textos `sr-only` del mapa quedan dentro del scroll y no estiran la página. */}
          <div className="barra-fina relative min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-7">
            <Mapa
              caso={caso}
              estados={mapa}
              recientes={recientes}
              apuntada={apuntada ?? (cubiertas ? null : undefined)}
              pie={
                <p className="text-[12.5px] leading-relaxed text-niebla">
                  {sesion.plan?.teoria ? (
                    <>
                      <span className="font-semibold text-papel">Tu teoría en una frase: </span>
                      {sesion.plan.teoria}
                    </>
                  ) : (
                    "Cada respuesta que respalda, expone o contradice una proposición la mueve en este mapa. Es lo que mira el tribunal al decidir."
                  )}
                </p>
              }
            />
          </div>
          {viene && (
            <div className="border-t border-linea px-4 py-3 sm:px-8">
              <LoQueViene texto={viene} />
            </div>
          )}
        </section>

        {/* Expediente y tablero: en el celular son pestañas; en pantallas grandes, un cajón sobre el mapa. */}
        {cajon && (
          <>
            <button type="button" aria-label="Cerrar" onClick={() => setVista("acta")} className="absolute inset-0 z-10 hidden cursor-default bg-noche/20 lg:block" />
            <aside
              ref={refCajon}
              tabIndex={-1}
              aria-label={vista === "expediente" ? "Expediente" : "Tablero"}
              className="z-20 flex min-h-0 flex-col outline-none bg-tinta-hondo lg:absolute lg:inset-y-0 lg:right-0 lg:w-[400px] lg:border-l lg:border-linea lg:shadow-[-20px_0_40px_-24px_rgb(20_33_61/0.35)]"
            >
              <div className="hidden items-center justify-between border-b border-linea px-4 py-2.5 lg:flex">
                <p className="text-[14px] font-bold">{vista === "expediente" ? "Expediente" : "Tablero"}</p>
                <button type="button" onClick={() => setVista("acta")} aria-label="Cerrar" className="tactil rounded-md p-1 text-niebla hover:text-papel">
                  <X size={16} />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                {vista === "expediente" ? (
                  <Expediente caso={caso} parte={sesion.parte} modo={sesion.modo} testigoActivo={testigo?.id} plan={sesion.plan} />
                ) : (
                  <Tablero
                    caso={caso}
                    sesion={sesion}
                    juez={juez}
                    rival={rival}
                    guia={paso ? guiaPaso(caso, paso, sesion.parte) : null}
                    intencion={intencion}
                    flotantes={flotantes}
                    mentor={notasMentor}
                  />
                )}
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
