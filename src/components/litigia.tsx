"use client";

import { ArrowUp, RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useCatalogo } from "@/lib/catedra";
import { consejos as calcularConsejos, preguntasSugeridas, type Consejo } from "@/lib/litigia/consejos";
import { useLitigIA, type MensajeLitigIA } from "@/lib/litigia/estado";
import { responderLocal } from "@/lib/litigia/local";
import { rutaValida, type Enlace } from "@/lib/litigia/manual";
import { vistazo, type Vistazo } from "@/lib/litigia/vistazo";
import { ruta } from "@/lib/ruta";
import { useStore } from "@/lib/store";
import { useEstadoIA } from "./ia";
import { cx } from "./ui";

/**
 * LitigIA: la asistente de la plataforma. Un botón flotante (en la audiencia, uno en el encabezado de la sala),
 * un globo cuando ve algo para recomendar y un chat. Con IA conversa con Claude; sin IA responde con el manual,
 * el glosario y lo que ve en pantalla.
 */

const nid = () => Math.random().toString(36).slice(2, 10);
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retrato de LitigIA: una abogada con toga, sobre el violeta que en la app identifica a la IA. */
export function AvatarLitigIA({ tam = 40, className }: { tam?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={tam} height={tam} viewBox="0 0 40 40" aria-hidden className={cx("shrink-0", className)}>
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-violeta)" />
          <stop offset="1" stopColor="var(--color-celeste)" />
        </linearGradient>
        <clipPath id={`c${id}`}>
          <circle cx="20" cy="20" r="20" />
        </clipPath>
      </defs>
      <circle cx="20" cy="20" r="20" fill={`url(#f${id})`} />
      <g clipPath={`url(#c${id})`}>
        {/* Pelo largo, por detrás */}
        <path d="M10.6 21.5C9.6 12.6 14.2 7.4 20.2 7.4c6.1 0 10.4 5.2 9.3 14.1-.4 3.6-1.4 6.6-3 8.3H13.6c-1.6-1.7-2.6-4.7-3-8.3Z" fill="#2a1c3d" />
        {/* Toga y cuello */}
        <path d="M5 40c.8-6.9 6-10.6 15-10.6S34.2 33.1 35 40Z" fill="#17203d" />
        <path d="M16.2 29.8 20 35.4l3.8-5.6c-1.1-.3-2.4-.4-3.8-.4s-2.7.1-3.8.4Z" fill="#fff" />
        <rect x="18.1" y="24" width="3.8" height="6.4" rx="1.9" fill="#e9b893" />
        {/* Cara */}
        <ellipse cx="20" cy="18.6" rx="5.8" ry="6.8" fill="#f4cfae" />
        {/* Flequillo de costado */}
        <path d="M14 17.4c-.2-5 2.6-7.6 6.4-7.6 3.6 0 6.3 2.5 6 6.3-2.6-.4-5.5-1.8-7.1-4-1 2.6-2.9 4.4-5.3 5.3Z" fill="#2a1c3d" />
        <circle cx="17.8" cy="19.4" r=".75" fill="#2a1c3d" />
        <circle cx="22.2" cy="19.4" r=".75" fill="#2a1c3d" />
        <path d="M18.4 22.6c1 .8 2.2.8 3.2 0" stroke="#b5654c" strokeWidth=".8" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Lo que LitigIA mira ahora, en pocas palabras, para el encabezado del chat. */
function mirando(v: Vistazo): string {
  if (v.sala) {
    const p = v.sala.paso;
    const momento =
      p?.kind === "examen"
        ? `${p.tipo === "directo" ? "directo" : "contra"} de ${v.sala.testigo ?? "un testigo"}`
        : p?.kind === "alegato"
          ? p.momento === "apertura"
            ? "alegatos de apertura"
            : "alegatos de cierre"
          : "audiencia";
    return `Tu audiencia: ${momento}`;
  }
  if (v.informe?.caso) return `Informe: ${v.informe.caso.titulo}`;
  const nombres: Partial<Record<Vistazo["pantalla"], string>> = {
    despacho: "El despacho",
    casos: "Los casos",
    "caso-nuevo": "Crear un caso",
    preparacion: "La preparación del caso",
    informe: "El informe",
    entrenamiento: "Entrenamiento",
    rivales: "Los rivales",
    progreso: "Tu progreso",
    guia: "La Guía del litigante",
    catedra: "La cátedra",
    cuenta: "Tu cuenta",
  };
  return nombres[v.pantalla] ?? "La plataforma";
}

/** Lo que ve y aconseja LitigIA, recalculado cuando cambia la pantalla o el estado. */
function useVistazo(): { v: Vistazo; cs: Consejo[] } {
  const pathname = usePathname();
  const sesionParam = useSearchParams().get("sesion");
  const cat = useCatalogo();
  const perfil = useStore((s) => s.perfil);
  const xp = useStore((s) => s.xp);
  const elo = useStore((s) => s.elo);
  const habilidades = useStore((s) => s.habilidades);
  const patrones = useStore((s) => s.patrones);
  const historial = useStore((s) => s.historial);
  const sesiones = useStore((s) => s.sesiones);
  const casosIA = useStore((s) => s.casosIA);
  const misiones = useStore((s) => s.misiones);
  const tutorial = useStore((s) => s.tutorial);
  const ajustes = useStore((s) => s.ajustes);
  const v = useMemo(
    () => vistazo(pathname, sesionParam, { perfil, xp, elo, habilidades, patrones, historial, sesiones, casosIA, misiones, tutorial, ajustes }, cat),
    [pathname, sesionParam, perfil, xp, elo, habilidades, patrones, historial, sesiones, casosIA, misiones, tutorial, ajustes, cat],
  );
  const cs = useMemo(() => calcularConsejos(v), [v]);
  return { v, cs };
}

/** Pantallas con su propio acompañamiento paso a paso: ahí LitigIA no aparece. */
const SIN_LITIGIA = ["/tutorial", "/diagnostico", "/bienvenida"];

export function LitigIA() {
  const pathname = usePathname();
  const perfil = useStore((s) => s.perfil);
  if (!perfil || SIN_LITIGIA.some((r) => pathname.startsWith(r))) return null;
  return <LitigIAActiva />;
}

function LitigIAActiva() {
  const { v, cs } = useVistazo();
  const abierto = useLitigIA((s) => s.abierto);
  const sugerir = useLitigIA((s) => s.sugerir);
  const vistos = useLitigIA((s) => s.vistos);
  const marcarVisto = useLitigIA((s) => s.marcarVisto);
  const [globo, setGlobo] = useState<Consejo | null>(null);
  const enAudiencia = v.pantalla === "audiencia";

  // En la audiencia, el globo espera a que no haya una pregunta en curso y respeta el mentor silenciado.
  const callada = Boolean(v.sala && (v.sala.ocupada || v.sala.mentorSilencioso));
  const candidato = sugerir && !abierto && !callada ? cs.find((c) => c.proactivo && !vistos.includes(c.id)) : undefined;
  // El consejo se recalcula con cada cambio del acta: la espera se cuenta por id, no por objeto.
  const ultimoCandidato = useRef(candidato);
  useEffect(() => {
    ultimoCandidato.current = candidato;
  });
  const idCandidato = candidato?.id;
  useEffect(() => {
    if (!idCandidato) return;
    const t = setTimeout(() => {
      const c = ultimoCandidato.current;
      if (!c || c.id !== idCandidato) return;
      setGlobo(c);
      marcarVisto(c.id);
    }, 1800);
    return () => clearTimeout(t);
  }, [idCandidato, marcarVisto]);
  useEffect(() => {
    if (!globo) return;
    const t = setTimeout(() => setGlobo(null), enAudiencia ? 12000 : 16000);
    return () => clearTimeout(t);
  }, [globo, enAudiencia]);
  // Si cambia la situación (otra pantalla, otro paso) o se abre el chat, el globo se va.
  const visible = globo && !abierto && cs.some((c) => c.id === globo.id) ? globo : null;

  // Un consejo que apareció (o pudo aparecer) y todavía no se leyó: el botón lo marca con un punto.
  const leidos = useLitigIA((s) => s.leidos);
  const pendiente = !abierto && cs.some((c) => c.proactivo && vistos.includes(c.id) && !leidos.includes(c.id));
  useEffect(() => {
    useLitigIA.setState({ pendiente });
  }, [pendiente]);

  return (
    <>
      {!enAudiencia && <Lanzador />}
      <AnimatePresence>{visible && <Globo consejo={visible} arriba={enAudiencia} cerrar={() => setGlobo(null)} />}</AnimatePresence>
      <AnimatePresence>{abierto && <Panel v={v} cs={cs} />}</AnimatePresence>
    </>
  );
}

/** Botón flotante, abajo a la derecha (en el celular, por encima de la barra de navegación). */
function Lanzador() {
  const abierto = useLitigIA((s) => s.abierto);
  const alternar = useLitigIA((s) => s.alternar);
  const pathname = usePathname();
  // La preparación (/sala sin audiencia) no tiene barra de navegación abajo.
  const sinBarra = pathname.startsWith("/sala");
  return (
    <button
      type="button"
      onClick={alternar}
      aria-expanded={abierto}
      aria-label={abierto ? "Cerrar LitigIA" : "Abrir LitigIA, tu asistente"}
      title="LitigIA, tu asistente"
      className={cx(
        "group fixed right-4 z-40 flex items-center gap-2 rounded-full bg-pizarra py-1 pr-1 pl-1 shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--color-violeta)_70%,transparent)] ring-1 ring-violeta/30 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:ring-violeta/60 active:translate-y-0 sm:pr-4 lg:right-6 lg:bottom-6 print:hidden",
        sinBarra ? "bottom-[max(1rem,env(safe-area-inset-bottom))]" : "bottom-[calc(4.9rem+env(safe-area-inset-bottom))]",
        abierto && "max-sm:hidden",
      )}
    >
      <span className="relative">
        <AvatarLitigIA tam={44} />
        <Punto />
      </span>
      <span className="hidden text-[13.5px] font-semibold text-papel sm:inline">LitigIA</span>
    </button>
  );
}

/** El acceso a LitigIA en el encabezado de la sala, junto a los ajustes. */
export function BotonLitigIA() {
  const abierto = useLitigIA((s) => s.abierto);
  const alternar = useLitigIA((s) => s.alternar);
  return (
    <button
      type="button"
      onClick={alternar}
      aria-expanded={abierto}
      aria-label="LitigIA, tu asistente"
      title="LitigIA, tu asistente"
      className={cx(
        "flex items-center gap-1.5 rounded-full p-1 text-[13px] transition-colors hover:bg-pizarra-claro xl:pr-3",
        abierto ? "bg-violeta/12 text-violeta-claro" : "text-niebla hover:text-papel",
      )}
    >
      <span className="relative">
        <AvatarLitigIA tam={28} />
        <Punto />
      </span>
      <span className="hidden font-semibold xl:inline">LitigIA</span>
    </button>
  );
}

/** Punto sobre el retrato cuando LitigIA tiene una sugerencia sin leer. */
function Punto() {
  const pendiente = useLitigIA((s) => s.pendiente);
  if (!pendiente) return null;
  return (
    <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-sello ring-2 ring-pizarra" aria-hidden>
      <span className="sr-only">Tiene una sugerencia sin leer</span>
    </span>
  );
}

function Globo({ consejo, arriba, cerrar }: { consejo: Consejo; arriba: boolean; cerrar: () => void }) {
  const abrir = useLitigIA((s) => s.abrir);
  const agregar = useLitigIA((s) => s.agregar);
  const marcarLeidos = useLitigIA((s) => s.marcarLeidos);
  const pathname = usePathname();
  const sinBarra = pathname.startsWith("/sala");
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: arriba ? -8 : 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: arriba ? -8 : 8 }}
      transition={{ duration: 0.18 }}
      className={cx(
        "fixed right-3 z-40 w-[min(21rem,calc(100vw-1.5rem))] rounded-2xl border border-violeta/30 bg-pizarra p-3.5 shadow-[0_18px_40px_-18px_rgb(20_33_61/0.45)] lg:right-6 print:hidden",
        arriba ? "top-[3.6rem] sm:top-[4.1rem]" : sinBarra ? "bottom-[calc(4.6rem+env(safe-area-inset-bottom))] lg:bottom-[5.4rem]" : "bottom-[calc(8.6rem+env(safe-area-inset-bottom))] lg:bottom-[5.4rem]",
      )}
    >
      <div className="flex items-start gap-2.5">
        <AvatarLitigIA tam={30} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-violeta-claro">LitigIA</p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-papel">{consejo.texto}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                agregar({ id: nid(), rol: "litigia", texto: consejo.explicacion, enlaces: consejo.enlace ? [consejo.enlace] : [], motor: "local" });
                marcarLeidos([consejo.id]);
                abrir();
                cerrar();
              }}
              className="rounded-lg bg-violeta px-3 py-1.5 text-[12.5px] font-semibold text-white transition-[filter] hover:brightness-110"
            >
              Contame más
            </button>
            <button
              type="button"
              onClick={() => {
                marcarLeidos([consejo.id]);
                cerrar();
              }}
              className="rounded-lg px-2.5 py-1.5 text-[12.5px] text-niebla hover:bg-pizarra-claro hover:text-papel"
            >
              Ahora no
            </button>
          </div>
        </div>
        <button type="button" onClick={cerrar} aria-label="Cerrar la sugerencia" className="-m-1 rounded p-1 text-niebla hover:text-papel">
          <X size={14} />
        </button>
      </div>
    </motion.div>
  );
}

/** Texto de LitigIA: párrafos, listas con guiones y enlaces internos [texto](/ruta). */
function TextoLitigIA({ texto }: { texto: string }) {
  const enlaces = (linea: string): ReactNode[] =>
    linea
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .split(/(\[[^\]]+\]\([^)\s]+\))/g)
      .map((trozo, i) => {
        const m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(trozo);
        if (!m) return <Fragment key={i}>{trozo}</Fragment>;
        return rutaValida(m[2]) ? (
          <Link key={i} href={m[2]} className="font-semibold text-violeta-claro underline decoration-violeta/40 underline-offset-2 hover:decoration-violeta">
            {m[1]}
          </Link>
        ) : (
          <Fragment key={i}>{m[1]}</Fragment>
        );
      });
  const bloques = texto.trim().split(/\n{2,}/);
  return (
    <>
      {bloques.map((b, i) => {
        const lineas = b.split("\n").filter((l) => l.trim());
        if (lineas.length && lineas.every((l) => /^\s*[-•]\s/.test(l)))
          return (
            <ul key={i} className="ml-4 list-disc space-y-1 marker:text-violeta/60">
              {lineas.map((l, j) => (
                <li key={j}>{enlaces(l.replace(/^\s*[-•]\s/, ""))}</li>
              ))}
            </ul>
          );
        return (
          <p key={i} className="whitespace-pre-line">
            {enlaces(b)}
          </p>
        );
      })}
    </>
  );
}

function Panel({ v, cs }: { v: Vistazo; cs: Consejo[] }) {
  const mensajes = useLitigIA((s) => s.mensajes);
  const cerrar = useLitigIA((s) => s.cerrar);
  const borrar = useLitigIA((s) => s.borrar);
  const sugerir = useLitigIA((s) => s.sugerir);
  const setSugerir = useLitigIA((s) => s.setSugerir);
  const perfil = useStore((s) => s.perfil);
  const forzarDemo = useStore((s) => s.ajustes.forzarDemo);
  const estadoIA = useEstadoIA();
  const conIA = Boolean(estadoIA?.ia && !forzarDemo);
  const [texto, setTexto] = useState("");
  const [esperando, setEsperando] = useState(false);
  const entrada = useRef<HTMLTextAreaElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const cancelar = useRef<AbortController | null>(null);
  // La respuesta usa lo que se ve en el momento de enviar, no lo que se veía al abrir el chat.
  const actual = useRef({ v, cs });
  useEffect(() => {
    actual.current = { v, cs };
  }, [v, cs]);

  // Al abrir con una conversación ya empezada, lo nuevo que ve LitigIA entra como mensaje suyo.
  useEffect(() => {
    const { mensajes: previos, leidos, agregar, marcarLeidos } = useLitigIA.getState();
    const nuevos = actual.current.cs.filter((c) => !leidos.includes(c.id)).slice(0, 2);
    if (!previos.length || !nuevos.length) return;
    agregar({ id: nid(), rol: "litigia", texto: nuevos.map((c) => c.explicacion).join("\n\n"), enlaces: nuevos.flatMap((c) => (c.enlace ? [c.enlace] : [])), motor: "local" });
    marcarLeidos(nuevos.map((c) => c.id));
  }, []);

  useEffect(() => {
    entrada.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
      cancelar.current?.abort();
    };
  }, [cerrar]);

  const ultimo = mensajes.at(-1);
  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensajes.length, ultimo?.texto]);

  const enviar = async (crudo: string) => {
    const t = crudo.trim().slice(0, 1000);
    if (!t || esperando) return;
    const { agregar, actualizar, marcarLeidos, mensajes: previos } = useLitigIA.getState();
    setTexto("");
    setEsperando(true);
    // Lo que LitigIA mostraba al abrir queda en la conversación (y la IA lo tiene en cuenta).
    const mostrados = previos.length ? [] : actual.current.cs.slice(0, 3);
    if (mostrados.length) {
      agregar({ id: nid(), rol: "litigia", texto: mostrados.map((c) => c.explicacion).join("\n\n"), enlaces: mostrados.flatMap((c) => (c.enlace ? [c.enlace] : [])), motor: "local" });
      marcarLeidos(mostrados.map((c) => c.id));
    }
    agregar({ id: nid(), rol: "persona", texto: t });
    const id = nid();
    agregar({ id, rol: "litigia", texto: "", escribiendo: true });
    const { v: va, cs: csa } = actual.current;
    let nota = "";
    try {
      if (conIA) {
        cancelar.current = new AbortController();
        const historial = useLitigIA
          .getState()
          .mensajes.filter((m) => !m.escribiendo && m.texto)
          .slice(-12)
          .map(({ rol, texto }) => ({ rol, texto }));
        try {
          const res = await fetch(ruta("/api/litigia"), {
            method: "POST",
            signal: cancelar.current.signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mensajes: historial, vistazo: { donde: va.donde, detalle: va.detalle, asistencia: va.asistencia } }),
          });
          if (!res.ok || !res.body) {
            const json = await res.json().catch(() => ({}));
            throw new Error(json.error ?? "No pude consultar a la IA.");
          }
          const lector = res.body.getReader();
          const dec = new TextDecoder();
          let acumulado = "";
          for (;;) {
            const { done, value } = await lector.read();
            if (done) break;
            acumulado += dec.decode(value, { stream: true });
            actualizar(id, { texto: acumulado });
          }
          acumulado += dec.decode();
          if (acumulado.trim()) {
            actualizar(id, { texto: acumulado.trim(), escribiendo: false, motor: "ia" });
            return;
          }
          throw new Error("La IA no respondió.");
        } catch (err) {
          if (cancelar.current?.signal.aborted) return;
          nota = `${err instanceof Error ? err.message : "No pude consultar a la IA."} Te respondo con lo que sé de la plataforma:\n\n`;
        }
      }
      // Sin IA: una pausa breve para que la respuesta no aparezca antes que la pregunta.
      await esperar(380);
      const r = responderLocal(t, va, csa);
      actualizar(id, { texto: nota + r.texto, enlaces: r.enlaces, escribiendo: false, motor: "local" });
    } finally {
      setEsperando(false);
    }
  };

  const sugeridas = preguntasSugeridas(v);
  const vacio = mensajes.length === 0;
  const nombre = perfil?.nombre.split(/\s+/)[0];

  return (
    <motion.div
      role="dialog"
      aria-label="LitigIA, tu asistente"
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 14, scale: 0.985 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex flex-col bg-tinta-hondo sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(40rem,calc(100dvh-2rem))] sm:w-[25rem] sm:overflow-hidden sm:rounded-2xl sm:border sm:border-violeta/30 sm:shadow-[0_30px_70px_-30px_rgb(20_33_61/0.55)] lg:right-6 lg:bottom-6 print:hidden"
    >
      <header className="flex items-center gap-3 border-b border-linea/70 bg-pizarra px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <AvatarLitigIA tam={40} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[15px] font-bold text-papel">LitigIA</p>
          <p className="truncate text-[12px] text-niebla">
            <span className="mr-1 inline-block size-1.5 translate-y-[-1px] rounded-full bg-ruda align-middle" aria-hidden />
            Mirando: {mirando(v)}
          </p>
        </div>
        {!vacio && (
          <button
            type="button"
            onClick={() => {
              cancelar.current?.abort();
              borrar();
            }}
            title="Empezar una conversación nueva"
            aria-label="Empezar una conversación nueva"
            className="rounded-lg p-2 text-niebla hover:bg-pizarra-claro hover:text-papel"
          >
            <RotateCcw size={16} />
          </button>
        )}
        <button type="button" onClick={cerrar} aria-label="Cerrar LitigIA" className="-mr-1 rounded-lg p-2 text-niebla hover:bg-pizarra-claro hover:text-papel">
          <X size={18} />
        </button>
      </header>

      <div ref={lista} className="relative flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
        {vacio && (
          <div className="space-y-4">
            <div className="text-[14px] leading-relaxed text-papel">
              <p>
                Hola{nombre ? `, ${nombre}` : ""}. Soy LitigIA, tu asistente. Te explico cómo funciona cada parte de la plataforma, te ayudo con la técnica y voy mirando lo que hacés para recomendarte el
                próximo paso.
              </p>
              {v.asistencia === "plataforma" && (
                <p className="mt-2 text-niebla">Estás en modo competencia: hasta que termine la audiencia, solo te ayudo con el uso de la sala.</p>
              )}
            </div>
            {cs.length > 0 && (
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-niebla">Lo que veo ahora</p>
                {cs.slice(0, 3).map((c) => (
                  <div key={c.id} className="rounded-xl border border-violeta/25 bg-violeta/[0.05] p-3 text-[13.5px] leading-snug text-papel">
                    <TextoLitigIA texto={c.explicacion} />
                    {c.enlace && <BotonEnlace enlace={c.enlace} />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {mensajes.map((m) => (
          <Mensaje key={m.id} m={m} />
        ))}
      </div>

      <div className="border-t border-linea/70 bg-pizarra px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {(vacio || (!esperando && ultimo?.rol === "litigia")) && (
          <div className="relative -mx-3 mb-2 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
            {sugeridas.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => void enviar(p)}
                className="shrink-0 rounded-full border border-violeta/30 bg-violeta/[0.06] px-3 py-1.5 text-[12.5px] text-violeta-claro transition-colors hover:bg-violeta/12"
              >
                {p}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void enviar(texto);
          }}
          className="flex items-end gap-2"
        >
          <label htmlFor="litigia-texto" className="sr-only">
            Escribile a LitigIA
          </label>
          <textarea
            id="litigia-texto"
            ref={entrada}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void enviar(texto);
              }
            }}
            rows={1}
            maxLength={1000}
            placeholder="Preguntale a LitigIA…"
            className="max-h-32 min-h-[2.75rem] flex-1 resize-none rounded-xl border border-linea bg-tinta-hondo px-3.5 py-2.5 text-[14px] text-papel [field-sizing:content] placeholder:text-niebla focus:border-violeta/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!texto.trim() || esperando}
            aria-label="Enviar"
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-violeta text-white transition-[filter,opacity] hover:brightness-110 disabled:opacity-40"
          >
            <ArrowUp size={18} />
          </button>
        </form>
        <div className="mt-2 flex items-center justify-between gap-3 text-[11.5px] text-niebla">
          <span>{conIA ? `Con IA${estadoIA?.modelo ? ` (${estadoIA.modelo})` : ""}. Puede equivocarse.` : "Sin IA conectada: respondo con el manual de la plataforma."}</span>
          <label className="flex shrink-0 cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={sugerir} onChange={(e) => setSugerir(e.target.checked)} className="accent-[var(--color-violeta)]" />
            Avisos
          </label>
        </div>
      </div>
    </motion.div>
  );
}

function BotonEnlace({ enlace }: { enlace: Enlace }) {
  const cerrar = useLitigIA((s) => s.cerrar);
  return (
    <Link
      href={enlace.href}
      onClick={() => {
        // En el celular el chat tapa la pantalla: se cierra al ir a otra.
        if (window.matchMedia("(max-width: 639px)").matches) cerrar();
      }}
      className="mt-2 inline-flex items-center rounded-lg border border-violeta/35 bg-pizarra px-3 py-1.5 text-[12.5px] font-semibold text-violeta-claro transition-colors hover:bg-violeta/10"
    >
      {enlace.rotulo}
    </Link>
  );
}

function Mensaje({ m }: { m: MensajeLitigIA }) {
  if (m.rol === "persona")
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-celeste-tenue px-3.5 py-2 text-[14px] leading-snug whitespace-pre-line text-papel">{m.texto}</p>
      </div>
    );
  return (
    <div className="flex items-start gap-2">
      <AvatarLitigIA tam={26} className="mt-0.5" />
      <div className="min-w-0 max-w-[88%] space-y-2 text-[14px] leading-relaxed text-papel">
        {m.texto ? (
          <TextoLitigIA texto={m.texto} />
        ) : (
          <p className="flex items-center gap-1 py-1.5" role="status" aria-label="LitigIA está escribiendo">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-latido rounded-full bg-violeta/60" style={{ animationDelay: `${i * 160}ms` }} />
            ))}
          </p>
        )}
        {!m.escribiendo && m.enlaces?.length ? (
          <div className="flex flex-wrap gap-2">
            {m.enlaces.map((e) => (
              <BotonEnlace key={e.href} enlace={e} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
