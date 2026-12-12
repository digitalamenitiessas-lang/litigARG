"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { motivoProcede } from "@/lib/catalogo";
import { useCatalogo } from "@/lib/catedra";
import { V } from "@/lib/edicion";
import { esControl } from "@/lib/hooks";
import type { MotivoObjecion } from "@/lib/types";
import { cx } from "../ui";

/**
 * Ventana de objeción: la contraparte acaba de preguntar (la pregunta está en el
 * acta, justo arriba) y el testigo está por responder. Primero hay un momento
 * de lectura; después corre el tiempo para objetar. Teclas: O objeta, 1-8 elige
 * el motivo, Enter deja responder.
 */
export function VentanaObjecion({
  tipoExamen,
  segundos,
  lectura = 1.2,
  sinLimite = false,
  guia,
  onObjetar,
  onDejar,
}: {
  tipoExamen: "directo" | "contra";
  segundos: number;
  /** Segundos para leer la pregunta antes de que empiece a correr el tiempo. */
  lectura?: number;
  /** Sin cuenta regresiva (tutorial). */
  sinLimite?: boolean;
  guia?: string;
  onObjetar: (m: MotivoObjecion) => void;
  onDejar: () => void;
}) {
  const cat = useCatalogo();
  const MOTIVOS_LISTA = cat.motivosActivos;
  const [eligiendo, setEligiendo] = useState(false);
  const [leyendo, setLeyendo] = useState(!sinLimite && lectura > 0);
  const [restante, setRestante] = useState(segundos);
  const resuelto = useRef(false);

  const dejar = () => {
    if (resuelto.current) return;
    resuelto.current = true;
    onDejar();
  };
  const objetar = (m: MotivoObjecion) => {
    if (resuelto.current) return;
    resuelto.current = true;
    onObjetar(m);
  };

  useEffect(() => {
    if (!leyendo) return;
    const t = setTimeout(() => setLeyendo(false), lectura * 1000);
    return () => clearTimeout(t);
  }, [leyendo, lectura]);

  useEffect(() => {
    if (eligiendo || leyendo || sinLimite) return;
    const t0 = Date.now();
    const inicial = restante;
    const id = setInterval(() => {
      const r = inicial - (Date.now() - t0) / 1000;
      if (r <= 0) {
        clearInterval(id);
        setRestante(0);
        dejar();
      } else setRestante(r);
    }, 50);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligiendo, leyendo, sinLimite]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (!eligiendo && (e.key === "o" || e.key === "O")) {
        e.preventDefault();
        setEligiendo(true);
      } else if (eligiendo && /^[1-8]$/.test(e.key)) {
        e.preventDefault();
        const m = MOTIVOS_LISTA[Number(e.key) - 1];
        if (m) objetar(m);
      } else if (e.key === "Enter" && !esControl(e.target)) {
        e.preventDefault();
        dejar();
      } else if (eligiendo && e.key === "Escape") {
        setEligiendo(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligiendo]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-xl border border-sello/50 bg-[linear-gradient(180deg,rgb(226_87_76/0.16),rgb(226_87_76/0.05))] p-3 shadow-[0_20px_50px_-20px_rgb(226_87_76/0.5)] backdrop-blur sm:p-4"
      role="dialog"
      aria-label="Ventana de objeción"
    >
      {guia && <p className="mb-2 rounded-lg bg-sol/10 px-3 py-2 text-[13px] text-sol-tinta">{guia}</p>}
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[12.5px] font-semibold text-sello-claro">
          <span className="size-1.5 animate-latido rounded-full bg-sello" aria-hidden />
          {eligiendo ? "¿Cuál es el motivo?" : leyendo ? "Leé la pregunta…" : "El testigo está por responder"}
        </p>
        {!eligiendo && !leyendo && !sinLimite && <p className="cifra text-[18px] font-bold text-sello-claro">{restante.toFixed(1)} s</p>}
      </div>
      {!eligiendo && !sinLimite && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-tinta-hondo">
          <div className={cx("h-full", leyendo ? "bg-niebla/40" : "bg-sello")} style={{ width: leyendo ? "100%" : `${(restante / segundos) * 100}%` }} />
        </div>
      )}

      {!eligiendo ? (
        <div className="mt-3 flex gap-2.5">
          <button
            onClick={() => setEligiendo(true)}
            className="titular flex-1 rounded-xl bg-sello px-4 py-3.5 text-[20px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_10px_30px_-10px_var(--color-sello)] transition hover:brightness-110 active:scale-[0.98]"
          >
            ¡Objeción! <span className="solo-teclado ml-1 align-middle text-xs font-medium opacity-70">(O)</span>
          </button>
          <button onClick={dejar} className="rounded-xl border border-linea bg-tinta-hondo/50 px-4 py-3 text-sm text-niebla hover:border-niebla/60 hover:text-papel">
            Dejar responder <span className="solo-teclado text-xs opacity-60">(Enter)</span>
          </button>
        </div>
      ) : (
        <div className="mt-3">
          {/* Columnas según el ancho del panel, no de la ventana: en escritorio el panel es angosto y «Hostigante o argumentativa» no cabe en cuatro. */}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
            {MOTIVOS_LISTA.map((m, i) => (
              <button
                key={m}
                onClick={() => objetar(m)}
                title={cat.motivos[m].definicion}
                className={cx(
                  "rounded-lg border bg-tinta-hondo/50 px-2.5 py-2 text-left text-[13px] transition-colors hover:border-sello hover:bg-sello/10",
                  motivoProcede(cat, m, tipoExamen) ? "border-linea" : "border-linea/40 text-niebla",
                )}
              >
                <span className="solo-teclado mr-1 text-[11px] text-niebla">{i + 1}</span>
                {cat.motivos[m].nombre}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            {tipoExamen === "contra" && !motivoProcede(cat, "sugestiva", "contra") ? <p className="text-xs text-niebla">En {V.contraexamen} las sugestivas están permitidas.</p> : <span />}
            <button onClick={() => setEligiendo(false)} className="text-xs text-niebla hover:text-papel">
              Volver
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
