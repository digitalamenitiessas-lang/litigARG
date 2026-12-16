"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { segun } from "../edicion";
import { useStore } from "../store";
import type { Enlace } from "./manual";

export interface MensajeLitigIA {
  id: string;
  rol: "persona" | "litigia";
  texto: string;
  enlaces?: Enlace[];
  /** Quién escribió la respuesta: la IA o el motor local. */
  motor?: "ia" | "local";
  /** La respuesta se está escribiendo. */
  escribiendo?: boolean;
}

interface EstadoLitigIA {
  abierto: boolean;
  /** Hay un consejo mostrado y sin leer (lo calcula el panel; no se guarda). */
  pendiente: boolean;
  mensajes: MensajeLitigIA[];
  /** Que LitigIA avise sola cuando ve algo para recomendar. */
  sugerir: boolean;
  /** Consejos ya mostrados en el globo: no vuelven a aparecer solos. */
  vistos: string[];
  /** Consejos ya leídos en el chat o descartados: dejan de marcar el botón con un punto. */
  leidos: string[];
  abrir: () => void;
  cerrar: () => void;
  alternar: () => void;
  agregar: (m: MensajeLitigIA) => void;
  actualizar: (id: string, cambios: Partial<MensajeLitigIA>) => void;
  borrar: () => void;
  marcarVisto: (id: string) => void;
  marcarLeidos: (ids: string[]) => void;
  setSugerir: (sugerir: boolean) => void;
}

const MAX_MENSAJES = 40;

export const useLitigIA = create<EstadoLitigIA>()(
  persist(
    (set) => ({
      abierto: false,
      pendiente: false,
      mensajes: [],
      sugerir: true,
      vistos: [],
      leidos: [],
      abrir: () => set({ abierto: true }),
      cerrar: () => set({ abierto: false }),
      alternar: () => set((s) => ({ abierto: !s.abierto })),
      agregar: (m) => set((s) => ({ mensajes: [...s.mensajes, m].slice(-MAX_MENSAJES) })),
      actualizar: (id, cambios) => set((s) => ({ mensajes: s.mensajes.map((m) => (m.id === id ? { ...m, ...cambios } : m)) })),
      borrar: () => set({ mensajes: [] }),
      marcarVisto: (id) => set((s) => (s.vistos.includes(id) ? s : { vistos: [...s.vistos, id].slice(-200) })),
      marcarLeidos: (ids) => set((s) => ({ leidos: [...s.leidos, ...ids.filter((id) => !s.leidos.includes(id))].slice(-200) })),
      setSugerir: (sugerir) => set({ sugerir }),
    }),
    {
      name: segun("litigarg-litigia", "litigarg-sv-litigia"),
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // La ventana abierta y las respuestas a medio escribir no se guardan.
      partialize: (s) => ({ mensajes: s.mensajes.filter((m) => !m.escribiendo && m.texto), sugerir: s.sugerir, vistos: s.vistos, leidos: s.leidos }),
    },
  ),
);

// Al borrar el perfil (empezar de nuevo, cerrar la cuenta), la conversación se va con él.
if (typeof window !== "undefined")
  useStore.subscribe((s, previo) => {
    if (previo.perfil && (!s.perfil || s.perfil.creado !== previo.perfil.creado)) useLitigIA.setState({ mensajes: [], vistos: [], leidos: [], abierto: false });
  });
