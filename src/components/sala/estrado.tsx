"use client";

import { motion } from "motion/react";
import type { EstadoTestigo, Testigo } from "@/lib/types";
import { Retrato, cx } from "../ui";

export type Activo = "juez" | "usuario" | "rival" | "testigo" | null;

/** Traduce quién tiene la palabra al color de su rol. */
export function rolDeActivo(a: Activo): "vos" | "rival" | "tribunal" | "testigo" | "otro" {
  return a === "usuario" ? "vos" : a === "rival" ? "rival" : a === "juez" ? "tribunal" : a === "testigo" ? "testigo" : "otro";
}

const COLOR: Record<Exclude<Activo, null>, string> = {
  juez: "var(--color-violeta)",
  usuario: "var(--color-celeste)",
  rival: "var(--color-sello)",
  testigo: "var(--color-manila)",
};
const TEXTO: Record<Exclude<Activo, null>, string> = {
  juez: "text-violeta-claro",
  usuario: "text-celeste",
  rival: "text-sello-claro",
  testigo: "text-manila",
};

const FEMENINO: Partial<Record<EstadoTestigo, string>> = { sereno: "serena", seguro: "segura", nervioso: "nerviosa", "incómodo": "incómoda" };

/** Ocupaciones terminadas en -a que no marcan género (taxista, policía, guardia). */
const SIN_GENERO = /(ista|ía|guardia|atleta|testigo)$/i;

export function esFemenina(t: Pick<Testigo, "femenina" | "ocupacion">): boolean {
  if (t.femenina !== undefined) return t.femenina;
  const primera = t.ocupacion.trim().split(/\s+/)[0] ?? "";
  return /a$/i.test(primera) && !SIN_GENERO.test(primera);
}

/** Estado del testigo concordado con su género: «nerviosa» para la cajera, «nervioso» para el gerente. */
export function rotuloEstado(estado: EstadoTestigo, t: Pick<Testigo, "femenina" | "ocupacion">): string {
  return esFemenina(t) ? (FEMENINO[estado] ?? estado) : estado;
}

export const TONO_ESTADO: Record<EstadoTestigo, string> = {
  sereno: "bg-ruda/15 text-ruda-tinta",
  seguro: "bg-celeste/15 text-celeste-claro",
  nervioso: "bg-sol/15 text-sol-tinta",
  incómodo: "bg-sol/15 text-sol-tinta",
  "a la defensiva": "bg-sello/15 text-sello-claro",
  hostil: "bg-sello/20 text-sello-claro",
};

/**
 * Estrado: un plano mínimo de la sala que muestra quién tiene la palabra y,
 * cuando declara un testigo, quién es y cómo está.
 */
export function Estrado({
  activo,
  testigo,
  estado,
  nombreUsuario,
  nombreRival,
  nombreJuez,
}: {
  activo: Activo;
  testigo: Testigo | null;
  estado: EstadoTestigo | null;
  nombreUsuario: string;
  nombreRival: string;
  nombreJuez: string;
}) {
  const quien =
    activo === "juez" ? nombreJuez : activo === "usuario" ? nombreUsuario : activo === "rival" ? nombreRival : activo === "testigo" ? testigo?.nombre : null;

  return (
    <div className="flex items-center gap-4 border-b border-linea/50 bg-[linear-gradient(180deg,var(--color-tinta-hondo),transparent)] px-4 py-2.5 sm:px-8">
      <Plano activo={activo} hayTestigo={Boolean(testigo)} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] text-niebla">Tiene la palabra</p>
        <p className={cx("truncate text-[14px] font-semibold", activo ? TEXTO[activo] : "text-niebla")}>{quien ?? "Sala en silencio"}</p>
      </div>
      {testigo && (
        <div className="flex min-w-0 shrink items-center gap-2.5 rounded-lg border border-manila/20 bg-manila/[0.05] py-1.5 pr-3 pl-1.5">
          <Retrato nombre={testigo.nombre} color="var(--color-manila)" tam={30} anillo={activo === "testigo"} />
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-[12.5px] font-semibold leading-tight">{testigo.nombre}</p>
            <p className="truncate text-[11px] text-niebla">{testigo.ocupacion}</p>
          </div>
          {estado && <span className={cx("shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium", TONO_ESTADO[estado])}>{rotuloEstado(estado, testigo)}</span>}
        </div>
      )}
    </div>
  );
}

function Plano({ activo, hayTestigo }: { activo: Activo; hayTestigo: boolean }) {
  const punto = (x: number, y: number, quien: Exclude<Activo, null>) => {
    const encendido = activo === quien;
    return (
      <g>
        {encendido && (
          <motion.circle
            cx={x}
            cy={y}
            r={4}
            fill="none"
            stroke={COLOR[quien]}
            strokeWidth={1.5}
            initial={{ r: 4, opacity: 0.9 }}
            animate={{ r: 12, opacity: 0 }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
        )}
        <circle cx={x} cy={y} r={encendido ? 4.8 : 3.4} fill={COLOR[quien]} opacity={encendido ? 1 : 0.35} />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 120 54" className="h-11 w-[100px] shrink-0" aria-hidden>
      {/* Estrado del tribunal */}
      <rect x="36" y="10" width="48" height="9" rx="2" fill="var(--color-pizarra-claro)" stroke="var(--color-linea)" />
      {punto(60, 5.5, "juez")}
      {/* Banco del testigo */}
      <rect x="4" y="25" width="24" height="7" rx="2" fill="var(--color-pizarra-claro)" stroke="var(--color-linea)" opacity={hayTestigo ? 1 : 0.4} />
      {hayTestigo && punto(16, 21, "testigo")}
      {/* Mesas de las partes */}
      <rect x="20" y="42" width="32" height="7" rx="2" fill="var(--color-pizarra-claro)" stroke="var(--color-linea)" />
      <rect x="68" y="42" width="32" height="7" rx="2" fill="var(--color-pizarra-claro)" stroke="var(--color-linea)" />
      {punto(36, 37.5, "rival")}
      {punto(84, 37.5, "usuario")}
    </svg>
  );
}
