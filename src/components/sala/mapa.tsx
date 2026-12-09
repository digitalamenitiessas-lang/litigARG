"use client";

import { Check, FileText, Minus, Pencil, UserRound } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { useCatalogo } from "@/lib/catedra";
import { V } from "@/lib/edicion";
import { etiquetaNorma } from "@/lib/normas";
import { NOMBRE_ESTADO, apellido, rotuloMovimiento, type EstadoProp } from "@/lib/teoria";
import type { Caso, EstadoProposicion, FuenteProp } from "@/lib/types";
import { cx } from "../ui";

/* Color y trazo de cada estado: el mapa se lee de lejos. */
const ESTILO: Record<EstadoProposicion, { borde: string; numero: string; barra: string; nota: string; fondo: string }> = {
  acreditada: {
    borde: "border-2 border-celeste",
    numero: "text-celeste",
    barra: "bg-celeste",
    nota: "text-celeste-claro",
    fondo: "bg-pizarra",
  },
  fragil: {
    borde: "border-2 border-fragil",
    numero: "text-sol",
    barra: "bg-fragil",
    nota: "text-fragil-texto",
    fondo: "bg-pizarra",
  },
  caida: {
    borde: "border-2 border-sello",
    numero: "text-sello",
    barra: "bg-sello",
    nota: "text-sello-claro",
    fondo: "bg-pizarra",
  },
  pendiente: {
    borde: "border-2 border-dashed border-pendiente",
    numero: "text-niebla",
    barra: "bg-pendiente",
    nota: "text-niebla",
    fondo: "bg-transparent",
  },
};

/** Ícono de cada fuente: relleno si ya surgió, ámbar si la impugnaron, punteado si falta. */
const GLIFO = {
  producida: "bg-celeste text-white",
  impugnada: "bg-fragil text-white",
  pendiente: "border-[1.5px] border-dashed border-pendiente text-niebla",
} as const;

export function Leyenda({ className }: { className?: string }) {
  const item = (marca: ReactNode, texto: string) => (
    <span className="flex items-center gap-1.5">
      {marca}
      {texto}
    </span>
  );
  return (
    <div className={cx("flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-niebla", className)}>
      {item(<span className="size-2.5 rounded-[2px] bg-celeste" />, "acreditada")}
      {item(<span className="size-2.5 rounded-[2px] bg-fragil" />, "frágil")}
      {item(<span className="size-2.5 rounded-[2px] bg-sello" />, "caída")}
      {item(<span className="size-2.5 rounded-[2px] border-[1.5px] border-dashed border-niebla" />, "sin prueba todavía")}
    </div>
  );
}

function nombreFuente(caso: Caso, f: FuenteProp): string {
  if (f.documento) return caso.prueba.find((d) => d.id === f.documento)?.titulo ?? f.documento;
  const t = caso.testigos.find((x) => x.id === f.testigo);
  return t ? apellido(t.nombre) : "Testigo";
}

/** Línea de estado bajo la proposición: el último movimiento, o qué le falta. */
function notaDe(e: EstadoProp, recien: boolean, antes: boolean): string {
  const ultimo = e.historia.at(-1);
  if (antes) return e.p.enAlegato ? "Se juega en el alegato final" : "Se prueba en la audiencia";
  if (e.p.enAlegato && !e.alegada) return e.estado === "caida" ? "Sin respaldo para alegarla" : "Se juega en el alegato final";
  if (!ultimo) return e.anunciada ? "Anunciada; falta la prueba" : "Todavía no surgió en la audiencia";
  const previo = e.historia.at(-2)?.estado ?? "pendiente";
  const rotulo = rotuloMovimiento(e.estado, ultimo.signo, previo);
  const prefijo = rotulo === "Se acreditó" ? (recien ? "Recién acreditada" : "Acreditada") : rotulo;
  return `${prefijo}. ${ultimo.texto}`;
}

export function Mapa({
  caso,
  estados,
  recientes,
  apuntada,
  editar,
  final,
  titulo = "Tu teoría del caso",
  intro,
  pie,
  className,
}: {
  caso: Caso;
  estados: EstadoProp[];
  /** Proposiciones que cambiaron con la última intervención. */
  recientes?: Set<string>;
  /** Número de la proposición a la que apunta lo que se está escribiendo. */
  apuntada?: number | null;
  /** Si se pasa, cada proposición se puede reescribir con palabras propias. */
  editar?: (id: string, texto: string) => void;
  /** Informe: muestra si se alegó y el recorrido de cada proposición. */
  final?: boolean;
  titulo?: string;
  /** Explicación breve bajo el título (en la preparación, qué es este mapa). */
  intro?: ReactNode;
  pie?: ReactNode;
  className?: string;
}) {
  const cat = useCatalogo();
  return (
    <section aria-label={titulo} className={cx("@container flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="titular text-[26px] @3xl:text-[30px]">{titulo}</h2>
        <Leyenda />
      </div>
      {intro}

      <div className="hidden gap-3.5 text-[12px] font-semibold text-niebla @3xl:grid @3xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1.2fr)_minmax(0,0.95fr)]">
        <span>Lo que tenés que probar</span>
        <span>Con qué</span>
        <span>Por qué importa</span>
      </div>

      <ol className="flex flex-col gap-5 @3xl:gap-4">
        {estados.map((e) => {
          const recien = recientes?.has(e.p.id) ?? false;
          const resaltada = recien || apuntada === e.numero;
          const st = ESTILO[e.estado];
          return (
            <li key={e.p.id} className="grid grid-cols-[minmax(0,1fr)] gap-2.5 @3xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1.2fr)_minmax(0,0.95fr)] @3xl:gap-3.5">
              <Tarjeta e={e} st={st} recien={recien} resaltada={resaltada} editar={editar} final={final} />

              <div className="flex flex-col gap-2">
                {/* Una sola lista por proposición: el ícono dice si es testigo o documento, y su relleno, en qué estado está. */}
                <ul className="overflow-hidden rounded-xl border border-linea/80 bg-pizarra/60" aria-label={`Prueba de la proposición ${e.numero}`}>
                  {e.fuentes.map((x, i) => (
                    <li
                      key={i}
                      className={cx(
                        "flex gap-2.5 px-3 py-2 text-[13px] leading-snug transition-colors duration-500",
                        i > 0 && "border-t border-linea/60",
                        x.estado === "producida" && "bg-celeste-tenue/60",
                        x.estado === "impugnada" && "bg-fragil-tenue/70",
                        x.estado === "pendiente" && "text-niebla",
                      )}
                    >
                      <span className={cx("mt-px grid size-[22px] shrink-0 place-items-center rounded-full transition-colors duration-500", GLIFO[x.estado])} aria-hidden>
                        {x.f.documento ? <FileText size={12} /> : <UserRound size={12} />}
                      </span>
                      <span className="min-w-0">
                        <b className="font-semibold text-papel">{nombreFuente(caso, x.f)}</b>
                        {" · "}
                        {x.f.debilidad !== undefined && x.estado === "pendiente" ? `si admite que ${x.f.dato}` : x.f.dato}
                        {x.estado === "pendiente" && !x.f.documento && (
                          <span className="block text-[11.5px]">{x.f.debilidad !== undefined ? `en su ${V.contraexamen}` : "falta que lo declare"}</span>
                        )}
                        {x.estado === "impugnada" && <span className="block text-[11.5px] text-fragil-texto">impugnado en el {V.contraexamen}</span>}
                        {x.estado === "producida" && <span className="sr-only"> (ya surgió en la audiencia)</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                {e.impugnaciones.length + e.contradicciones.length > 0 && (
                  <ul className="flex flex-col gap-1.5" aria-label={`En contra de la proposición ${e.numero}`}>
                    {e.impugnaciones.map((t) => (
                      <li key={t} className="flex gap-2 px-1 text-[12.5px] leading-snug text-fragil-texto">
                        <Minus size={14} className="mt-0.5 shrink-0" aria-hidden /> {t}
                      </li>
                    ))}
                    {e.contradicciones.map((t) => (
                      <li key={t} className="flex gap-2 px-1 text-[12.5px] leading-snug text-sello-claro">
                        <Minus size={14} className="mt-0.5 shrink-0" aria-hidden /> {t}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <ul className="flex flex-col gap-2 text-[13px] leading-snug" aria-label={`Por qué importa la proposición ${e.numero}`}>
                {e.p.normas.map((n) => {
                  const norma = cat.normasPorId[n.id];
                  return (
                    <li key={n.id} className="rounded-[10px] border border-linea bg-pizarra px-3 py-2">
                      <b className="font-semibold">{norma ? etiquetaNorma(norma) : n.id}</b> · {n.porque}
                    </li>
                  );
                })}
                {e.p.normas.length === 0 && e.p.porque && <li className="rounded-[10px] border border-linea bg-pizarra px-3 py-2">{e.p.porque}</li>}
                {e.p.normas.length === 0 && !e.p.porque && caso.controvertidos[e.p.controvertido ?? -1] && (
                  <li className="px-1 text-niebla">Hecho controvertido: {caso.controvertidos[e.p.controvertido!].replace(/\.$/, "").toLowerCase()}.</li>
                )}
              </ul>
            </li>
          );
        })}
      </ol>
      {pie}
    </section>
  );
}

function Tarjeta({
  e,
  st,
  recien,
  resaltada,
  editar,
  final,
}: {
  e: EstadoProp;
  st: (typeof ESTILO)[EstadoProposicion];
  recien: boolean;
  resaltada: boolean;
  editar?: (id: string, texto: string) => void;
  final?: boolean;
}) {
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(e.texto);
  const segmentos = e.fuentes.map((x) => x.estado);
  return (
    <motion.div
      layout="position"
      className={cx("relative rounded-xl px-4 py-3.5 transition-shadow duration-500", st.borde, st.fondo, resaltada && "shadow-[0_0_0_6px_var(--color-celeste-tenue)]")}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cx("font-maquina text-[13px] font-bold", st.numero)}>Proposición {e.numero}</span>
        <span className="flex items-center gap-2 text-[11.5px] text-niebla">
          {e.anunciada && !final && <span title="La anunciaste en el alegato de apertura">anunciada</span>}
          {final &&
            (e.alegada ? (
              <span className="flex items-center gap-1 text-ruda">
                <Check size={12} aria-hidden /> alegada
              </span>
            ) : (
              <span>no la alegaste</span>
            ))}
          {editar && !editando && (
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="tactil flex items-center gap-1 hover:text-papel"
              aria-label={`Reescribir la proposición ${e.numero}`}
            >
              <Pencil size={12} aria-hidden /> con tus palabras
            </button>
          )}
        </span>
      </div>
      {editando && editar ? (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            editar(e.p.id, borrador);
            setEditando(false);
          }}
          className="mt-1.5 flex flex-col gap-2"
        >
          <textarea
            value={borrador}
            onChange={(ev) => setBorrador(ev.target.value)}
            rows={2}
            maxLength={200}
            autoFocus
            onFocus={(ev) => ev.currentTarget.select()}
            aria-label={`Texto de la proposición ${e.numero}`}
            className="w-full resize-none rounded-lg border border-linea bg-pizarra px-3 py-2 text-[15px] leading-snug outline-none focus:border-celeste"
          />
          <div className="flex gap-3 text-[12.5px]">
            <button type="submit" className="tactil font-semibold text-celeste">
              Guardar
            </button>
            <button
              type="button"
              className="tactil text-niebla hover:text-papel"
              onClick={() => {
                setBorrador(e.p.texto);
                editar(e.p.id, "");
                setEditando(false);
              }}
            >
              Volver a la sugerida
            </button>
          </div>
        </form>
      ) : (
        <p className={cx("mt-1.5 text-[16.5px] leading-snug font-semibold", e.estado === "caida" && "text-niebla line-through decoration-sello/70 decoration-2")}>{e.texto}</p>
      )}
      {segmentos.length > 0 && (
        <div
          className="mt-3 flex gap-1"
          role="img"
          aria-label={`Respaldo: ${segmentos.filter((x) => x !== "pendiente").length} de ${segmentos.length}. Estado: ${NOMBRE_ESTADO[e.estado]}.`}
        >
          {segmentos.map((x, i) => (
            <span key={i} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-500", x === "producida" ? st.barra : x === "impugnada" ? "bg-fragil" : "bg-linea")} />
          ))}
        </div>
      )}
      <motion.p
        key={`${e.estado}-${e.historia.length}`}
        initial={recien ? { opacity: 0, y: 3 } : false}
        animate={{ opacity: 1, y: 0 }}
        className={cx("mt-2 text-[12.5px] leading-snug font-semibold", st.nota)}
      >
        {notaDe(e, recien, !!editar)}
      </motion.p>
    </motion.div>
  );
}

/** Barra oscura al pie del mapa: lo que se viene en la audiencia. */
export function LoQueViene({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl bg-noche px-4 py-3 text-white">
      <span className="text-[13px] font-semibold">Lo que viene</span>
      <span className="text-[14px] leading-snug text-[#d6dceb]">{texto}</span>
    </div>
  );
}

const PUNTO: Record<EstadoProposicion, string> = {
  acreditada: "bg-celeste",
  fragil: "bg-fragil",
  caida: "bg-sello",
  pendiente: "border-[1.5px] border-dashed border-pendiente bg-pizarra",
};

/** Informe: cómo se movió cada proposición a lo largo de la audiencia, momento por momento. */
export function Recorrido({ estados }: { estados: EstadoProp[] }) {
  const conMovimiento = estados.filter((e) => e.historia.length > 0);
  if (!conMovimiento.length) return <p className="text-[13px] text-niebla">Ninguna proposición se movió durante la audiencia.</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[12px] font-semibold text-niebla">Cómo se movió cada una</p>
      <ol className="flex flex-col gap-3">
        {conMovimiento.map((e) => (
          <li key={e.p.id} className="grid grid-cols-[minmax(0,1fr)] gap-1.5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4">
            <span className="font-maquina text-[13px] font-bold">Proposición {e.numero}</span>
            <ol className="flex flex-col gap-1.5">
              {e.historia.map((m, i, h) => (
                <li key={i} className="flex items-start gap-2.5 text-[13px] leading-snug">
                  <span className={cx("mt-1 size-2.5 shrink-0 rounded-full", PUNTO[m.estado])} aria-hidden />
                  <span>
                    <span className="font-semibold">{rotuloMovimiento(m.estado, m.signo, h[i - 1]?.estado ?? "pendiente")}.</span> {m.texto}
                  </span>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </div>
  );
}
