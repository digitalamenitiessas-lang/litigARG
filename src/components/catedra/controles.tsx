"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "../ui";

/** Interruptor accesible (role="switch"). */
export function Interruptor({
  activo,
  onCambiar,
  etiqueta,
  className,
}: {
  activo: boolean;
  onCambiar: (v: boolean) => void;
  etiqueta: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      title={etiqueta}
      onClick={() => onCambiar(!activo)}
      className={cx(
        "tactil inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full border transition-colors",
        activo ? "border-celeste bg-celeste/85" : "border-linea bg-tinta-hondo",
        className,
      )}
    >
      <span
        className={cx(
          "absolute size-4 rounded-full shadow transition-[left,background-color] duration-150",
          activo ? "left-[18px] bg-tinta-hondo" : "left-[2px] bg-niebla",
        )}
      />
    </button>
  );
}

/** Deslizador de 0 a 1 que se muestra en porcentaje. */
export function Deslizador({
  etiqueta,
  valor,
  onCambiar,
  base,
  ayuda,
  deshabilitado,
}: {
  etiqueta: string;
  valor: number;
  onCambiar: (v: number) => void;
  /** Valor de base del sistema: si difiere, se marca como ajustado. */
  base?: number;
  ayuda?: string;
  deshabilitado?: boolean;
}) {
  const pct = Math.round(valor * 100);
  const ajustado = base !== undefined && Math.round(base * 100) !== pct;
  return (
    <label className={cx("flex flex-col gap-1", deshabilitado && "opacity-45")}>
      <span className="flex items-baseline justify-between gap-3 text-[12.5px]">
        <span className="text-niebla">
          {etiqueta}
          {ajustado && <MarcaAjuste />}
        </span>
        <span className="cifra text-[15px] font-semibold text-papel">{pct}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        disabled={deshabilitado}
        onChange={(e) => onCambiar(Number(e.target.value) / 100)}
        className="h-1.5 w-full cursor-pointer accent-[var(--color-celeste)]"
        aria-describedby={undefined}
      />
      {ayuda && <span className="text-[11.5px] text-niebla/80">{ayuda}</span>}
    </label>
  );
}

/** Contador con botones. */
export function Contador({
  etiqueta,
  valor,
  onCambiar,
  min,
  max,
  paso = 1,
  formato = (v: number) => String(v),
  base,
}: {
  etiqueta: string;
  valor: number;
  onCambiar: (v: number) => void;
  min: number;
  max: number;
  paso?: number;
  formato?: (v: number) => string;
  base?: number;
}) {
  const ajustado = base !== undefined && base !== valor;
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13.5px]">
        {etiqueta}
        {ajustado && <MarcaAjuste />}
      </span>
      <span className="flex items-center gap-1">
        <button
          type="button"
          aria-label={`Restar a ${etiqueta.toLowerCase()}`}
          disabled={valor <= min}
          onClick={() => onCambiar(Math.max(min, valor - paso))}
          className="tactil grid size-7 place-items-center rounded-md border border-linea text-niebla hover:border-celeste/60 hover:text-papel disabled:opacity-35"
        >
          <Minus size={13} />
        </button>
        <span className="cifra w-14 text-center text-[17px] font-semibold" aria-live="polite">
          {formato(valor)}
        </span>
        <button
          type="button"
          aria-label={`Sumar a ${etiqueta.toLowerCase()}`}
          disabled={valor >= max}
          onClick={() => onCambiar(Math.min(max, valor + paso))}
          className="tactil grid size-7 place-items-center rounded-md border border-linea text-niebla hover:border-celeste/60 hover:text-papel disabled:opacity-35"
        >
          <Plus size={13} />
        </button>
      </span>
    </div>
  );
}

export function Segmentos<T extends string | number>({
  opciones,
  valor,
  onCambiar,
  etiqueta,
}: {
  opciones: { id: T; nombre: string; detalle?: string }[];
  valor: T;
  onCambiar: (v: T) => void;
  etiqueta: string;
}) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
      {opciones.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          role="radio"
          aria-checked={valor === o.id}
          onClick={() => onCambiar(o.id)}
          className={cx(
            "rounded-lg border px-3 py-2.5 text-left transition-colors",
            valor === o.id ? "border-celeste bg-celeste/10" : "border-linea bg-pizarra/50 hover:border-niebla/60",
          )}
        >
          <span className="block text-[13.5px] font-semibold">{o.nombre}</span>
          {o.detalle && <span className="mt-0.5 block text-[12px] leading-snug text-niebla">{o.detalle}</span>}
        </button>
      ))}
    </div>
  );
}

/** Punto violeta: este valor lo cambió la cátedra respecto de la base del sistema. */
export function MarcaAjuste() {
  return <span className="ml-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-violeta align-middle" title="Ajustado por la cátedra" aria-label="ajustado por la cátedra" />;
}

export function Bloque({
  titulo,
  bajada,
  onRestablecer,
  children,
  className,
}: {
  titulo: string;
  bajada?: ReactNode;
  onRestablecer?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("flex flex-col gap-4", className)}>
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-linea/60 pb-2.5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-papel">{titulo}</h2>
          {bajada && <p className="mt-0.5 max-w-[68ch] text-[13px] leading-relaxed text-niebla">{bajada}</p>}
        </div>
        {onRestablecer && (
          <button type="button" onClick={onRestablecer} className="tactil flex shrink-0 items-center gap-1.5 text-[12px] text-niebla hover:text-papel">
            <RotateCcw size={12} /> Volver a la base
          </button>
        )}
      </header>
      {children}
    </section>
  );
}

export const CAMPO =
  "w-full rounded-lg border border-linea bg-tinta-hondo/60 px-3 py-2 text-[14px] outline-none transition-colors placeholder:text-niebla/60 focus:border-celeste";

export function mmss(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
