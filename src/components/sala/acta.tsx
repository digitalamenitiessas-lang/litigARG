"use client";

import { AlertTriangle, CheckCircle2, Mic, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NOMBRE_CALIDAD, SIMBOLO } from "@/lib/devolucion";
import { useCatalogo } from "@/lib/catedra";
import { fechaFallo } from "@/lib/jurisprudencia";
import { resumenOral } from "@/lib/oratoria";
import { MOTIVOS } from "@/lib/procedimiento";
import { chipsDe } from "@/lib/teoria";
import type { Calidad, Caso, Cita, CodigoProcesalPenal, EntradaActa, Fuero, Hablante, Parte } from "@/lib/types";
import { FundamentoObjecion } from "../fundamento";
import { Sello, cx } from "../ui";

const ETIQUETA_FORMA: Record<string, { texto: string; tono: string }> = {
  abierta: { texto: "abierta", tono: "text-ruda" },
  cerrada: { texto: "cerrada", tono: "text-celeste-claro" },
  sugestiva: { texto: "sugestiva", tono: "text-sol" },
  compuesta: { texto: "compuesta", tono: "text-sello-claro" },
};

export const TONO_CALIDAD: Record<Calidad, string> = {
  brillante: "bg-ruda/20 text-ruda-tinta",
  buena: "bg-celeste/15 text-celeste-claro",
  imprecisa: "bg-sol/15 text-sol-tinta",
  error: "bg-sello/20 text-sello-claro",
};

/** Cada actor tiene su color: celeste vos, rojo la contraparte, violeta el tribunal, manila el testigo. */
export type Rol = "vos" | "rival" | "tribunal" | "testigo" | "otro";

export const ROL: Record<Rol, { linea: string; nombre: string; fondo: string }> = {
  vos: { linea: "border-celeste", nombre: "text-celeste", fondo: "bg-celeste/[0.07]" },
  rival: { linea: "border-sello", nombre: "text-sello-claro", fondo: "" },
  tribunal: { linea: "border-violeta", nombre: "text-violeta-claro", fondo: "" },
  testigo: { linea: "border-manila/70", nombre: "text-manila", fondo: "" },
  otro: { linea: "border-linea", nombre: "text-papel", fondo: "" },
};

export function rolDe(hablante: Hablante, parteUsuario: Parte): Rol {
  if (hablante === parteUsuario) return "vos";
  if (hablante === "A" || hablante === "B") return "rival";
  if (hablante === "juez") return "tribunal";
  if (hablante === "testigo") return "testigo";
  return "otro";
}

export function Acta({
  entradas,
  parteUsuario,
  nuevas,
  modo,
  pie,
  caso,
}: {
  entradas: EntradaActa[];
  parteUsuario: Parte;
  nuevas: Set<string>;
  modo: "guiado" | "competencia";
  pie?: ReactNode;
  /** Con el caso, cada respuesta muestra qué le hizo a la teoría del caso. */
  caso?: Caso;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const montada = useRef(false);
  const ultimoVisto = useRef<string | undefined>(undefined);
  /** La persona está leyendo el final del acta: el acta la acompaña. Si sube a releer, no se la mueve hasta que llegue algo nuevo. */
  const siguiendo = useRef(true);
  const visibles = entradas.filter((e) => e.hablante !== "mentor");
  const ultimo = visibles[visibles.length - 1]?.id;

  // Las entradas aparecen animadas y crecen después de agregarse; también cambia el alto de la caja cuando cambia el compositor.
  // Mientras se sigue el final, cada cambio de tamaño vuelve a bajar. Subir con la rueda, el dedo o el teclado deja de seguir.
  useEffect(() => {
    const el = caja.current;
    const interior = contenido.current;
    if (!el || !interior) return;
    let previo = el.scrollTop;
    const alDesplazar = () => {
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) siguiendo.current = true;
      else if (el.scrollTop < previo) siguiendo.current = false;
      previo = el.scrollTop;
    };
    const observador = new ResizeObserver(() => {
      if (siguiendo.current) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
    el.addEventListener("scroll", alDesplazar, { passive: true });
    observador.observe(el);
    observador.observe(interior);
    return () => {
      el.removeEventListener("scroll", alDesplazar);
      observador.disconnect();
    };
  }, []);

  // Al entrar (o al recargar) el acta abre en lo último; después acompaña cada intervención nueva.
  // El pie cambia con cada tecla: eso solo baja si la persona ya seguía el final, no si subió a releer.
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const nueva = ultimo !== ultimoVisto.current;
    ultimoVisto.current = ultimo;
    if (nueva) siguiendo.current = true;
    if (!montada.current || siguiendo.current) el.scrollTo({ top: el.scrollHeight, behavior: montada.current ? "smooth" : "auto" });
    montada.current = true;
  }, [ultimo, pie]);

  return (
    <div ref={caja} className="barra-fina relative h-full overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
      <div ref={contenido} className="mx-auto flex max-w-[46rem] flex-col gap-4">
        {visibles.map((e) => (
          <Linea key={e.id} e={e} parteUsuario={parteUsuario} nueva={nuevas.has(e.id)} modo={modo} caso={caso} />
        ))}
        {pie}
        <div className="h-2" />
      </div>
    </div>
  );
}

const TONO_CHIP = {
  bien: "bg-celeste-tenue text-celeste-claro",
  mal: "bg-fragil-tenue text-fragil-texto",
  neutro: "bg-pizarra-claro text-niebla",
} as const;

function Linea({ e, parteUsuario, nueva, modo, caso }: { e: EntradaActa; parteUsuario: Parte; nueva: boolean; modo: "guiado" | "competencia"; caso?: Caso }) {
  if (e.hablante === "sistema") {
    return (
      <motion.div
        initial={nueva ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        className="flex items-center gap-3 pt-1 text-[12px] text-niebla"
      >
        <span className="h-px min-w-6 flex-1 bg-linea/70" aria-hidden />
        <span className="max-w-[80%] text-center italic">{e.texto}</span>
        <span className="h-px min-w-6 flex-1 bg-linea/70" aria-hidden />
      </motion.div>
    );
  }
  if (e.tipo === "resolucion") return <Resolucion e={e} nueva={nueva} fuero={caso?.fuero} codigo={caso?.codigoProcesal} />;

  const rol = rolDe(e.hablante, parteUsuario);
  const propio = rol === "vos";
  const etiqueta =
    e.tipo === "objecion"
      ? `objeta: ${e.motivo ? MOTIVOS[e.motivo].nombre.toLowerCase() : ""}`
      : e.tipo === "pregunta"
        ? "pregunta"
        : e.tipo === "respuesta"
          ? "responde"
          : e.tipo === "alegato"
            ? "alega"
            : e.tipo === "veredicto"
              ? "resuelve"
              : "";

  const chips = caso && e.toques?.length ? chipsDe(caso, parteUsuario, e.toques) : [];
  const listaChips = chips.length > 0 && (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <span key={c.texto} className={cx("rounded-full px-2.5 py-1 text-[11.5px] font-semibold", TONO_CHIP[c.tono])}>
          {c.texto}
        </span>
      ))}
    </div>
  );

  // La respuesta del testigo es lo que mueve la teoría del caso: va en una tarjeta.
  if (e.tipo === "respuesta") {
    return (
      <motion.div
        initial={nueva ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="ml-3 rounded-xl border border-linea bg-pizarra px-4 py-3 shadow-[0_1px_0_rgb(20_33_61/0.04)] sm:ml-6"
      >
        <p className="text-[12px] font-semibold text-manila">{e.nombre} · testigo</p>
        {e.gesto && <p className="mt-0.5 text-[13px] text-niebla italic">({e.gesto.texto})</p>}
        <div className="mt-1 text-[16.5px] leading-snug font-medium">
          <TextoProgresivo texto={e.texto} animar={nueva} />
        </div>
        {listaChips}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={nueva ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div
        className={cx(
          "border-l-2 pl-4",
          ROL[rol].linea,
          propio && cx("rounded-r-lg py-2.5 pr-4", ROL[rol].fondo),
          e.tipo === "objecion" && "rounded-r-lg bg-sello/[0.07] py-2.5 pr-4",
        )}
      >
        <Encabezado e={e} rol={rol} etiqueta={etiqueta} modo={modo} />
        <div className={cx("mt-1 leading-relaxed", e.tipo === "alegato" ? "text-[16px]" : "text-[15px]")}>
          <TextoProgresivo texto={e.texto} animar={nueva && !propio} />
        </div>
      </div>
      <div className="pl-[18px]">
        {e.oral && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-niebla">
            <Mic size={12} className={e.oral.segundos > e.oral.limite ? "text-sello" : "text-celeste"} />
            <span className={e.oral.segundos > e.oral.limite ? "text-sello-claro" : undefined}>{resumenOral(e.oral)}</span>
          </p>
        )}
        {e.citas && e.citas.length > 0 && <Citas citas={e.citas} />}
        {listaChips}
        {e.calidad && e.porque && modo === "guiado" && <p className="mt-1.5 text-[12.5px] leading-snug text-niebla">{e.porque}</p>}
        {e.perdida && (
          <p className="mt-1.5 text-[12px] text-sol">
            Se te pasó una objeción: {MOTIVOS[e.perdida].nombre.toLowerCase()}.{modo === "guiado" && e.porque ? ` ${e.porque}` : ""}
          </p>
        )}
      </div>
    </motion.div>
  );
}

function Encabezado({ e, rol, etiqueta, modo }: { e: EntradaActa; rol: Rol; etiqueta: string; modo: "guiado" | "competencia" }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
      <span className={cx("font-semibold", ROL[rol].nombre)}>{e.nombre}</span>
      {etiqueta && <span className="text-niebla">{etiqueta}</span>}
      {/* La forma solo se muestra en las preguntas propias: en las del rival adelantaría la respuesta. */}
      {e.forma && rol === "vos" && modo === "guiado" && <span className={cx("text-[11px]", ETIQUETA_FORMA[e.forma].tono)}>{ETIQUETA_FORMA[e.forma].texto}</span>}
      {e.calidad && <InsigniaCalidad calidad={e.calidad} />}
    </p>
  );
}

export function InsigniaCalidad({ calidad, grande }: { calidad: Calidad; grande?: boolean }) {
  return (
    <span
      title={NOMBRE_CALIDAD[calidad]}
      className={cx("inline-flex items-center gap-1 rounded-md font-bold", grande ? "px-2 py-0.5 text-sm" : "px-1.5 py-px text-[11px]", TONO_CALIDAD[calidad])}
    >
      {SIMBOLO[calidad]}
      <span className="font-medium">{NOMBRE_CALIDAD[calidad].toLowerCase()}</span>
    </span>
  );
}

/** Intervención que se está generando en vivo (streaming). */
export function EnVivo({ nombre, texto, propio }: { nombre: string; texto: string; propio: boolean }) {
  const rol: Rol = propio ? "vos" : "rival";
  return (
    <div className={cx("border-l-2 pl-4", ROL[rol].linea)}>
      <p className="flex items-center gap-2 text-[12px]">
        <span className={cx("font-semibold", ROL[rol].nombre)}>{nombre}</span>
        <span className="text-niebla">alega</span>
        <span className="flex items-center gap-1 text-[11px] text-sello-claro">
          <span className="size-1.5 animate-latido rounded-full bg-sello" aria-hidden /> en vivo
        </span>
      </p>
      <div className="mt-1 text-[16px] leading-relaxed">
        <span className="whitespace-pre-wrap">{texto}</span>
        <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-latido bg-current" aria-hidden />
      </div>
    </div>
  );
}

/** Indicador de espera con la voz del personaje que está pensando. */
export function Pensando({ nombre, accion, rol, ia = false }: { nombre: string; accion: string; rol: Rol; ia?: boolean }) {
  return (
    <div className={cx("flex items-center gap-3 border-l-2 border-dashed py-1 pl-4", ROL[rol].linea, rol === "testigo" && "ml-5 sm:ml-8")} role="status">
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 animate-latido rounded-full bg-niebla" style={{ animationDelay: `${i * 0.2}s` }} />
        ))}
      </span>
      <span className="text-[13px] text-niebla">
        <span className={ROL[rol].nombre}>{nombre}</span> {accion}
      </span>
      {ia && (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-violeta-claro" title="La respuesta la escribe la IA en tiempo real">
          <Sparkles size={11} className="animate-latido" aria-hidden /> IA
        </span>
      )}
    </div>
  );
}

function TextoProgresivo({ texto, animar }: { texto: string; animar: boolean }) {
  const [n, setN] = useState(animar ? 0 : texto.length);
  useEffect(() => {
    if (!animar) return;
    const paso = Math.max(2, Math.ceil(texto.length / 90));
    const id = setInterval(() => {
      setN((v) => {
        if (v + paso >= texto.length) {
          clearInterval(id);
          return texto.length;
        }
        return v + paso;
      });
    }, 16);
    return () => clearInterval(id);
  }, [texto, animar]);
  return (
    <span className="whitespace-pre-wrap">
      {texto.slice(0, n)}
      {n < texto.length && <span className="opacity-0">{texto.slice(n)}</span>}
    </span>
  );
}

function Citas({ citas }: { citas: Cita[] }) {
  const cat = useCatalogo();
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {citas.map((c) => {
        const n = c.normaId ? cat.normasPorId[c.normaId] : null;
        const f = c.falloId ? cat.fallosPorId[c.falloId] : null;
        const ok = c.estado === "verificada";
        return (
          <span
            key={c.texto}
            title={
              f
                ? `${f.autos} (${f.tribunal}, ${fechaFallo(f)}): ${f.sumario}`
                : n
                  ? `${n.titulo}: ${n.sintesis}`
                  : "Esta cita no está en la base normativa del simulador: verificala."
            }
            className={cx(
              "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px]",
              ok ? "bg-ruda/12 text-ruda-tinta" : c.estado === "no_pertinente" ? "bg-sol/12 text-sol-tinta" : "bg-sello/12 text-sello-claro",
            )}
          >
            {ok ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
            {c.texto}
            <span className="opacity-75">
              {ok ? (f ? "fallo del caso" : "verificada") : c.estado === "no_pertinente" ? "existe, pero no es del caso" : "no verificada"}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** El sello del tribunal: el único momento estridente de la interfaz. */
export function Resolucion({ e, nueva, fuero, codigo }: { e: EntradaActa; nueva: boolean; fuero?: Fuero; codigo?: CodigoProcesalPenal }) {
  // Se apila según el ancho del acta, no de la ventana: en escritorio la columna del acta puede ser angosta.
  return (
    <div className="@container">
      <div className="flex flex-col items-start gap-x-5 gap-y-2.5 py-1.5 @md:flex-row @md:items-center">
        <Sello tono={e.haLugar ? "violeta" : "niebla"} animar={nueva} rotar={-7} className="text-[15px]">
          {e.haLugar ? "Ha lugar" : "No ha lugar"}
        </Sello>
        <div className="min-w-0 flex-1">
          <p className="text-[14px]">
            <span className="font-semibold text-violeta-claro">{e.nombre}: </span>
            {e.texto}
          </p>
          {fuero && e.motivo && <FundamentoObjecion fuero={fuero} motivo={e.motivo} codigo={codigo} className="mt-1" />}
        </div>
      </div>
    </div>
  );
}
