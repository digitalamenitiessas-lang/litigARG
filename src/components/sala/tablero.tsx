"use client";

import { Lightbulb } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { FUEROS } from "@/lib/casos";
import { conviccionPropia, otra } from "@/lib/motor";
import type { Juez, Rival } from "@/lib/npcs";
import type { Caso, EntradaActa, Sesion } from "@/lib/types";
import { ConGlosario } from "../glosario";
import { BarraProgreso, Retrato, cx } from "../ui";

export interface Flotante {
  id: string;
  texto: string;
  tono: "sol" | "ruda" | "sello";
}

export function Tablero({
  caso,
  sesion,
  juez,
  rival,
  guia,
  intencion,
  flotantes,
  mentor,
}: {
  caso: Caso;
  sesion: Sesion;
  juez: Juez;
  rival: Rival;
  guia: string | null;
  intencion: string | null;
  flotantes: Flotante[];
  mentor: EntradaActa[];
}) {
  const c = conviccionPropia(sesion);
  const f = FUEROS[caso.fuero];
  const m = sesion.medidores;
  const registro = (sesion.registro ?? []).slice(-4).reverse();

  return (
    <div className="barra-fina flex h-full flex-col gap-5 overflow-y-auto p-4 [&>section+section]:border-t [&>section+section]:border-linea/50 [&>section+section]:pt-5">
      <section aria-label="Tribunal">
        <div className="flex items-center gap-3">
          <Retrato nombre={juez.nombre} color="var(--color-violeta)" tam={40} />
          <div className="min-w-0">
            <p className="text-[11px] text-violeta-claro">Tribunal</p>
            <p className="truncate text-sm font-semibold">{juez.nombre}</p>
            <p className="text-xs text-niebla">{juez.perfil}</p>
          </div>
        </div>
        <Balanza valor={c} izquierda={f.partes[otra(sesion.parte)]} derecha={f.partes[sesion.parte]} />
        {registro.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1" aria-label="Por qué se movió la balanza">
            <AnimatePresence initial={false}>
              {registro.map((mv) => (
                <motion.li
                  key={mv.id}
                  layout
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-2 text-[12px] leading-snug"
                >
                  <span className={cx("w-7 shrink-0 text-right font-semibold tabular-nums", mv.delta > 0 ? "text-ruda" : "text-sello-claro")}>
                    {mv.delta > 0 ? "+" : ""}
                    {mv.delta}
                  </span>
                  <span className="text-niebla">{mv.texto}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      <section className="grid grid-cols-2 gap-4" aria-label="Medidores">
        <div>
          <p className="text-[11px] text-niebla">Credibilidad</p>
          <p className={cx("cifra text-[34px] leading-none font-bold", tonoCredibilidad(m.credibilidad))}>{m.credibilidad}</p>
          <BarraProgreso valor={m.credibilidad} color={colorCredibilidad(m.credibilidad)} alto={3} className="mt-2" />
        </div>
        <div className="relative">
          <p className="text-[11px] text-niebla">XP en la audiencia</p>
          <p className="cifra text-[34px] leading-none font-bold text-sol">{m.xp}</p>
          {m.combo >= 2 && <p className="text-[11px] font-semibold text-sol">Racha de objeciones ×{m.combo}</p>}
          <Flotantes flotantes={flotantes} />
        </div>
      </section>

      {mentor.length > 0 && (
        <section className="relative !border-t-0 !pt-3 rounded-lg bg-sol/[0.06] p-3 pl-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:rounded-l-lg before:bg-sol" aria-label="Mentor" aria-live="polite">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-sol">
            <Lightbulb size={13} /> Mentor
          </p>
          <ul className="flex flex-col gap-2 text-[13px] leading-relaxed">
            {mentor
              .slice(-3)
              .reverse()
              .map((n, i) => (
                <li key={n.id} className={cx(i > 0 && "text-niebla")}>
                  <ConGlosario texto={n.texto} />
                </li>
              ))}
          </ul>
        </section>
      )}

      <section aria-label="Contraparte">
        <div className="flex items-center gap-3">
          <Retrato nombre={rival.nombre} color={rival.color} tam={38} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-sello-claro">Contraparte</p>
            <p className="truncate text-sm font-semibold">{rival.nombre}</p>
            <p className="text-xs text-niebla">{rival.apodo}</p>
          </div>
          <p className="cifra text-[20px] font-bold text-niebla" title="Puntaje de litigante">
            {rival.elo}
          </p>
        </div>
        {intencion && sesion.modo === "guiado" && (
          <p className="mt-2.5 text-[13px] text-niebla">
            <span className="font-semibold text-sello-claro">Lo que busca: </span>
            {intencion}
          </p>
        )}
      </section>

      {guia && sesion.modo === "guiado" && (
        <section className="text-[13px] leading-relaxed" aria-label="Qué hacer ahora">
          <p className="mb-1.5 text-xs font-semibold text-celeste">Qué se hace en esta etapa</p>
          <ConGlosario texto={guia} />
        </section>
      )}
    </div>
  );
}

const tonoCredibilidad = (v: number) => (v >= 70 ? "text-ruda" : v >= 45 ? "text-sol" : "text-sello");
const colorCredibilidad = (v: number) => (v >= 70 ? "var(--color-ruda)" : v >= 45 ? "var(--color-sol)" : "var(--color-sello)");

export function Flotantes({ flotantes }: { flotantes: Flotante[] }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 -top-2 flex flex-col items-center">
      <AnimatePresence>
        {flotantes.map((fl) => (
          <motion.span
            key={fl.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: -14 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.6 }}
            className={cx("whitespace-nowrap text-sm font-bold", fl.tono === "sol" ? "text-sol" : fl.tono === "ruda" ? "text-ruda" : "text-sello")}
          >
            {fl.texto}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Tablero compacto para el celular: siempre visible arriba del acta. */
export function TableroCompacto({ sesion, etapa, flotantes }: { sesion: Sesion; etapa: string; flotantes: Flotante[] }) {
  const c = conviccionPropia(sesion);
  const m = sesion.medidores;
  const ultimo = (sesion.registro ?? []).at(-1);
  return (
    <div className="border-b border-linea/50 bg-tinta-hondo px-4 py-2 lg:hidden">
      <div className="flex items-center gap-3 text-[11px]">
        <span className="truncate font-semibold text-celeste">{etapa}</span>
        <span className="ml-auto text-niebla">
          Credibilidad <span className={cx("font-semibold", tonoCredibilidad(m.credibilidad))}>{m.credibilidad}</span>
        </span>
        <span className="relative font-semibold text-sol">
          {m.xp} XP
          <Flotantes flotantes={flotantes} />
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-2" aria-label={`Convicción del tribunal: ${c}`}>
        <span className="text-[10px] text-sello-claro">Contraparte</span>
        <div className="relative h-1.5 flex-1 rounded-full bg-gradient-to-r from-sello/50 via-linea to-celeste/50">
          <motion.span
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-tinta bg-violeta-claro"
            animate={{ left: `${50 + c / 2}%` }}
            transition={{ type: "spring", stiffness: 80, damping: 14 }}
          />
        </div>
        <span className="text-[10px] text-celeste">Vos</span>
      </div>
      {ultimo && (
        <p className="mt-1 truncate text-[11px] text-niebla">
          <span className={ultimo.delta > 0 ? "text-ruda" : "text-sello-claro"}>
            {ultimo.delta > 0 ? "+" : ""}
            {ultimo.delta}
          </span>{" "}
          {ultimo.texto}
        </p>
      )}
    </div>
  );
}

/** Balanza: la inclinación del tribunal, siempre vista desde tu parte. */
function Balanza({ valor, izquierda, derecha }: { valor: number; izquierda: string; derecha: string }) {
  const giro = Math.max(-14, Math.min(14, (valor / 100) * 14));
  const texto =
    valor > 35 ? "El tribunal se inclina a tu favor" : valor > 10 ? "Leve ventaja tuya" : valor < -35 ? "El tribunal se inclina en tu contra" : valor < -10 ? "Leve ventaja de la contraparte" : "Equilibrio";
  return (
    <div className="mt-4 rounded-xl border border-linea/50 bg-tinta-hondo/70 px-3 pt-3 pb-2.5">
      <svg viewBox="0 0 200 74" className="w-full" role="img" aria-label={`Convicción del tribunal: ${texto}`}>
        <line x1="100" y1="14" x2="100" y2="66" stroke="var(--color-violeta)" strokeOpacity="0.8" strokeWidth="2.5" />
        <rect x="80" y="64" width="40" height="5" rx="2" fill="var(--color-violeta)" fillOpacity="0.8" />
        <motion.g animate={{ rotate: giro }} style={{ originX: "100px", originY: "16px" }} transition={{ type: "spring", stiffness: 60, damping: 12 }}>
          <line x1="28" y1="16" x2="172" y2="16" stroke="var(--color-violeta)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M14 40 Q28 50 42 40" fill="none" stroke="var(--color-sello)" strokeWidth="3" strokeLinecap="round" />
          <line x1="28" y1="16" x2="16" y2="40" stroke="var(--color-violeta)" strokeOpacity="0.45" />
          <line x1="28" y1="16" x2="40" y2="40" stroke="var(--color-violeta)" strokeOpacity="0.45" />
          <path d="M158 40 Q172 50 186 40" fill="none" stroke="var(--color-celeste)" strokeWidth="3" strokeLinecap="round" />
          <line x1="172" y1="16" x2="160" y2="40" stroke="var(--color-violeta)" strokeOpacity="0.45" />
          <line x1="172" y1="16" x2="184" y2="40" stroke="var(--color-violeta)" strokeOpacity="0.45" />
        </motion.g>
        <circle cx="100" cy="14" r="4" fill="var(--color-violeta-claro)" />
      </svg>
      <div className="mt-1 flex justify-between text-[10.5px]">
        <span className="text-sello-claro">{izquierda}</span>
        <span className="text-celeste">{derecha}</span>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-linea/50 pt-2">
        <p className="text-[13px] font-medium">{texto}</p>
        <p className={cx("cifra text-[18px] font-bold", valor > 0 ? "text-celeste" : valor < 0 ? "text-sello-claro" : "text-niebla")}>
          {valor > 0 ? "+" : ""}
          {Math.round(valor)}
        </p>
      </div>
    </div>
  );
}
