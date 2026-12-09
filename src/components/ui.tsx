"use client";

import { motion } from "motion/react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { iniciales } from "@/lib/npcs";
import type { Fuero } from "@/lib/types";

export function cx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

type Variante = "primario" | "secundario" | "fantasma" | "peligro";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm transition-[background-color,border-color,color,filter,transform] duration-150 active:translate-y-px";

const ESTILOS: Record<Variante, string> = {
  primario:
    "bg-celeste font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_6px_16px_-8px_color-mix(in_oklab,var(--color-celeste)_55%,transparent)] hover:bg-celeste-claro",
  secundario: "border border-linea bg-pizarra text-papel hover:border-celeste/50 hover:bg-tinta-hondo",
  fantasma: "text-niebla hover:bg-pizarra hover:text-papel",
  peligro: "bg-sello font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] hover:brightness-110",
};

export function Boton({
  variante = "primario",
  className,
  ...props
}: ComponentProps<"button"> & { variante?: Variante }) {
  return <button {...props} className={cx(BASE, "disabled:pointer-events-none disabled:opacity-45", ESTILOS[variante], className)} />;
}

export function BotonLink({
  variante = "primario",
  className,
  ...props
}: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link {...props} className={cx(BASE, ESTILOS[variante], className)} />;
}

type Tono = "neutro" | "celeste" | "sello" | "sol" | "ruda" | "manila" | "violeta";

export function Chip({ children, tono = "neutro", className }: { children: ReactNode; tono?: Tono; className?: string }) {
  const t = {
    neutro: "bg-pizarra-claro text-niebla",
    celeste: "bg-celeste/12 text-celeste-claro",
    sello: "bg-sello/15 text-sello-claro",
    sol: "bg-sol/12 text-sol-tinta",
    ruda: "bg-ruda/12 text-ruda-tinta",
    manila: "bg-manila/12 text-manila",
    violeta: "bg-violeta/15 text-violeta-claro",
  }[tono];
  return <span className={cx("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", t, className)}>{children}</span>;
}

export function Retrato({ nombre, color = "var(--color-celeste)", tam = 44, anillo }: { nombre: string; color?: string; tam?: number; anillo?: boolean }) {
  return (
    <div
      aria-hidden
      className="relative grid shrink-0 place-items-center rounded-full font-bold ancho"
      style={{
        width: tam,
        height: tam,
        fontSize: tam * 0.34,
        color: `color-mix(in oklab, ${color} 55%, #0b1428)`,
        background: `radial-gradient(circle at 32% 26%, color-mix(in oklab, ${color} 22%, white), color-mix(in oklab, ${color} 45%, white) 72%)`,
        boxShadow: anillo ? `0 0 0 2px var(--color-tinta), 0 0 0 3.5px ${color}` : `inset 0 0 0 1px color-mix(in oklab, ${color} 35%, transparent)`,
      }}
    >
      {iniciales(nombre)}
    </div>
  );
}

export function BarraProgreso({ valor, color = "var(--color-celeste)", alto = 6, className }: { valor: number; color?: string; alto?: number; className?: string }) {
  return (
    <div className={cx("w-full overflow-hidden rounded-full bg-pizarra-claro", className)} style={{ height: alto }}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(0, Math.min(100, valor))}%`, background: color }} />
    </div>
  );
}

/**
 * Panel: superficie de pantalla para controles y datos.
 * "plano" no dibuja caja: el contenido apoya directo sobre la tinta, con el título sobre una línea.
 */
export function Panel({
  children,
  className,
  titulo,
  accion,
  plano,
  id,
}: {
  children: ReactNode;
  className?: string;
  titulo?: ReactNode;
  accion?: ReactNode;
  plano?: boolean;
  /** Ancla para saltar a la sección desde un índice. */
  id?: string;
}) {
  return (
    <section id={id} className={cx(plano ? "" : "rounded-xl border border-linea/70 bg-pizarra p-5", id && "scroll-mt-20", className)}>
      {(titulo || accion) && (
        <header className={cx("mb-4 flex items-center justify-between gap-3", plano && "border-b border-linea/60 pb-2.5")}>
          {titulo && <h2 className="text-[14.5px] font-semibold text-papel">{titulo}</h2>}
          {accion}
        </header>
      )}
      {children}
    </section>
  );
}

/** Encabezado de página: título expandido, bajada y acción a la derecha. */
export function Encabezado({ titulo, bajada, accion, className }: { titulo: ReactNode; bajada?: ReactNode; accion?: ReactNode; className?: string }) {
  return (
    <header className={cx("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="min-w-0 max-w-2xl">
        <h1 className="titular text-[34px] sm:text-[44px]">{titulo}</h1>
        {bajada && <div className="mt-2.5 text-[15px] leading-relaxed text-niebla">{bajada}</div>}
      </div>
      {accion}
    </header>
  );
}

/** Sello del juzgado. Cae sobre la página cuando el tribunal resuelve. */
export function Sello({
  children,
  tono = "violeta",
  animar,
  className,
  rotar = -6,
  retraso = 0,
}: {
  children: ReactNode;
  tono?: "violeta" | "sello" | "ruda" | "niebla" | "sol" | "tinta";
  animar?: boolean;
  className?: string;
  rotar?: number;
  retraso?: number;
}) {
  const color = {
    violeta: "text-violeta",
    sello: "text-sello",
    ruda: "text-ruda",
    niebla: "text-niebla",
    sol: "text-sol",
    // Sobre papel: violeta de almohadilla, más oscuro.
    tinta: "text-[#5a3db3]",
  }[tono];
  return (
    <motion.span
      initial={animar ? { scale: 1.9, opacity: 0, rotate: rotar - 12 } : false}
      animate={{ scale: 1, opacity: 1, rotate: rotar }}
      transition={{ type: "spring", stiffness: 520, damping: 18, delay: retraso }}
      className={cx("sello-tinta", color, className)}
    >
      {children}
    </motion.span>
  );
}

/** Color de carátula por fuero. */
export const COLOR_FUERO: Record<Fuero, string> = {
  laboral: "var(--color-laboral)",
  civil: "var(--color-civil)",
  penal: "var(--color-penal)",
};

export function Solapa({ fuero, className }: { fuero: Fuero; className?: string }) {
  return <span className={cx("solapa", className)} style={{ background: COLOR_FUERO[fuero] }} aria-hidden />;
}

export function Cargando({ texto }: { texto: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-niebla" role="status">
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 rounded-full bg-celeste animate-latido" style={{ animationDelay: `${i * 0.2}s` }} />
        ))}
      </span>
      {texto}
    </div>
  );
}

export const DIFICULTAD = ["", "Inicial", "Intermedia", "Avanzada"];
