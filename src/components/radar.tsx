"use client";

import type { Habilidades } from "@/lib/adaptativo";
import { DIMENSIONES, DIMENSIONES_LISTA } from "@/lib/gamificacion";

/** Perfil de litigante: radar de seis dimensiones. */
export function Radar({ habilidades, tam = 260, comparar }: { habilidades: Habilidades; tam?: number; comparar?: Habilidades }) {
  const c = tam / 2;
  const r = tam / 2 - 34;
  const margen = 56; // espacio lateral para las etiquetas
  const ang = (i: number) => (Math.PI * 2 * i) / DIMENSIONES_LISTA.length - Math.PI / 2;
  const punto = (i: number, v: number) => [c + Math.cos(ang(i)) * r * (v / 100), c + Math.sin(ang(i)) * r * (v / 100)];
  const poligono = (h: Habilidades) =>
    DIMENSIONES_LISTA.map((d, i) => punto(i, Math.max(4, h[d].valor)).join(",")).join(" ");

  return (
    <svg
      viewBox={`${-margen} 0 ${tam + margen * 2} ${tam}`}
      width="100%"
      style={{ maxWidth: tam + margen * 2 }}
      role="img"
      aria-label="Perfil de habilidades de litigación"
    >
      {[25, 50, 75, 100].map((v) => (
        <polygon
          key={v}
          points={DIMENSIONES_LISTA.map((_, i) => punto(i, v).join(",")).join(" ")}
          fill="none"
          stroke="var(--color-linea)"
          strokeWidth={v === 100 ? 1.2 : 0.7}
        />
      ))}
      {DIMENSIONES_LISTA.map((_, i) => {
        const [x, y] = punto(i, 100);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--color-linea)" strokeWidth={0.7} />;
      })}
      {comparar && <polygon points={poligono(comparar)} fill="none" stroke="var(--color-niebla)" strokeDasharray="3 3" strokeWidth={1} />}
      <polygon points={poligono(habilidades)} fill="color-mix(in oklab, var(--color-celeste) 22%, transparent)" stroke="var(--color-celeste)" strokeWidth={1.8} strokeLinejoin="round" />
      {DIMENSIONES_LISTA.map((d, i) => {
        const [x, y] = punto(i, Math.max(4, habilidades[d].valor));
        return <circle key={d} cx={x} cy={y} r={3} fill="var(--color-celeste)" />;
      })}
      {DIMENSIONES_LISTA.map((d, i) => {
        const [x, y] = punto(i, 116);
        const anchor = Math.abs(Math.cos(ang(i))) < 0.2 ? "middle" : Math.cos(ang(i)) > 0 ? "start" : "end";
        return (
          <g key={d}>
            <text x={x} y={y - 4} textAnchor={anchor} fontSize={11} fill="var(--color-niebla)">
              {DIMENSIONES[d].corto}
            </text>
            <text x={x} y={y + 10} textAnchor={anchor} fontSize={11} fontWeight={600} fill="var(--color-papel)">
              {habilidades[d].valor}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
