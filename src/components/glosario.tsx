"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { fragmentar, type Fragmento } from "@/lib/glosario";

/** Texto con los términos técnicos explicados al pasar el cursor o al tocarlos. */
export function ConGlosario({ texto }: { texto: string }) {
  return (
    <>
      {fragmentar(texto).map((f, i) => (f.entrada ? <Termino key={i} f={f} /> : <span key={i}>{f.texto}</span>))}
    </>
  );
}

const ANCHO = 288;

function Termino({ f }: { f: Fragmento }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; arriba: boolean } | null>(null);

  const abrir = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - ANCHO - 8));
    const arriba = r.top > 140;
    setPos({ left, top: arriba ? r.top - 6 : r.bottom + 6, arriba });
  };
  const cerrar = () => setPos(null);

  return (
    <span
      ref={ref}
      onMouseEnter={abrir}
      onMouseLeave={cerrar}
      onFocus={abrir}
      onBlur={cerrar}
      className="termino"
      tabIndex={0}
      role="button"
      aria-label={`${f.texto}: ${f.entrada!.definicion}`}
    >
      {f.texto}
      {pos &&
        createPortal(
          <span
            role="tooltip"
            className="definicion-flotante"
            style={{ left: pos.left, top: pos.top, width: ANCHO, transform: pos.arriba ? "translateY(-100%)" : undefined }}
          >
            <strong className="font-semibold capitalize">{f.entrada!.termino}.</strong> {f.entrada!.definicion}
          </span>,
          document.body,
        )}
    </span>
  );
}
