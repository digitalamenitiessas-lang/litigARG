"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { sonidos, type Sonido } from "./efectos";
import { useStore } from "./store";

/** El foco está en un control que ya responde al Enter (botón, enlace, campo): un atajo global no se lo roba. */
export function esControl(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && t.closest("button, a[href], input, textarea, select, [role='button'], [contenteditable='true']") !== null;
}

/** true cuando el estado persistido en localStorage ya se cargó (false en el servidor). */
export function useHidratado(): boolean {
  return useSyncExternalStore(
    (cb) => useStore.persist.onFinishHydration(cb),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
}

/* ---------- Zona visible real (celulares con el teclado abierto) ---------- */

function suscribirVista(cb: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener("resize", cb);
  vv?.addEventListener("scroll", cb);
  window.addEventListener("resize", cb);
  return () => {
    vv?.removeEventListener("resize", cb);
    vv?.removeEventListener("scroll", cb);
    window.removeEventListener("resize", cb);
  };
}

function leerVista() {
  const vv = window.visualViewport;
  if (!vv) return "";
  return `${Math.round(vv.height)}:${Math.round(vv.offsetTop)}:${window.innerHeight}:${vv.scale.toFixed(2)}`;
}

/**
 * En iOS y Android el teclado tapa la parte de abajo sin achicar `100dvh`: una pantalla de alto fijo
 * (la sala) queda con el cuadro de escritura escondido. Esto devuelve el estilo que la ajusta al área
 * que se ve, y si el teclado está abierto. Con zoom de pellizco no toca nada.
 */
export function useZonaVisible(): { estilo: CSSProperties | undefined; teclado: boolean; bajo: boolean } {
  const v = useSyncExternalStore(suscribirVista, leerVista, () => "");
  if (!v) return { estilo: undefined, teclado: false, bajo: false };
  const [alto, desfase, total, escala] = v.split(":").map(Number);
  const teclado = escala < 1.05 && total - alto > 120;
  // Poco alto útil: teléfono apaisado o teclado abierto.
  const bajo = (teclado ? alto : total) < 560;
  return teclado ? { estilo: { height: alto, transform: `translateY(${desfase}px)` }, teclado, bajo } : { estilo: undefined, teclado, bajo };
}

export function useSonido() {
  const activo = useStore((s) => s.ajustes.sonido);
  return (s: Sonido) => {
    if (activo) sonidos[s]();
  };
}
