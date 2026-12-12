"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { ruta } from "@/lib/ruta";
import { cx } from "./ui";

/**
 * Piezas comunes para que se note cuándo trabaja la IA: un sello, un botón, una tarjeta para lo que escribió y un
 * indicador de espera. Todo en violeta, el color que en la app identifica a la IA.
 */

export interface EstadoIA {
  ia: boolean;
  /** "Claude Opus 5.5", o null sin IA. */
  modelo: string | null;
}

let consulta: Promise<EstadoIA> | null = null;

/** Si el servidor tiene IA y con qué modelo. Se consulta una vez por carga de página; null mientras tanto. */
export function useEstadoIA(): EstadoIA | null {
  const [estado, setEstado] = useState<EstadoIA | null>(null);
  useEffect(() => {
    let vigente = true;
    consulta ??= fetch(ruta("/api/estado"))
      .then((r) => r.json() as Promise<EstadoIA>)
      .catch(() => ({ ia: false, modelo: null }));
    consulta.then((e) => vigente && setEstado(e));
    return () => {
      vigente = false;
    };
  }, []);
  return estado;
}

/** Sello chico: "IA", o el texto que se pase ("Con IA", "Escrito con IA"). */
export function SelloIA({
  texto = "IA",
  modelo,
  titulo,
  className,
}: {
  texto?: ReactNode;
  modelo?: string | null;
  /** Texto al pasar el puntero; por defecto, con qué modelo se hizo. */
  titulo?: string;
  className?: string;
}) {
  return (
    <span
      title={titulo ?? (modelo ? `Hecho con ${modelo}` : "Hecho con inteligencia artificial")}
      className={cx(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-violeta/12 px-2 py-0.5 text-[11px] font-semibold text-violeta-claro ring-1 ring-violeta/25",
        className,
      )}
    >
      <Sparkles size={11} aria-hidden /> {texto}
    </span>
  );
}

/** Botón para pedirle algo a la IA. */
export function BotonIA({ className, children, ...props }: ComponentProps<"button">) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violeta to-celeste px-4 py-2.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_6px_16px_-8px_color-mix(in_oklab,var(--color-violeta)_60%,transparent)] transition-[filter,transform] duration-150 hover:brightness-110 active:translate-y-px disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Lo que escribió la IA, en un recuadro que lo deja claro. */
export function TarjetaIA({
  titulo,
  modelo,
  accion,
  children,
  className,
}: {
  titulo: ReactNode;
  modelo?: string | null;
  accion?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("rounded-xl border border-violeta/30 bg-violeta/[0.05] p-4", className)}>
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <SelloIA texto="Con IA" modelo={modelo} />
        <h3 className="text-sm font-semibold">{titulo}</h3>
        {modelo && <span className="text-[11px] text-niebla">· {modelo}</span>}
        {accion && <span className="ml-auto">{accion}</span>}
      </header>
      {children}
    </section>
  );
}

/** Espera mientras la IA trabaja: dice qué está haciendo. */
export function PensandoIA({ texto, className }: { texto: string; className?: string }) {
  return (
    <p role="status" className={cx("flex items-center gap-2 text-[13px] text-violeta-claro", className)}>
      <Sparkles size={15} className="animate-latido" aria-hidden />
      {texto}
    </p>
  );
}
