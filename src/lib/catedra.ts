"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ajustesBase, construirCatalogo, type AjustesCatedra, type Catalogo } from "./catalogo";

/**
 * Ajustes de la cátedra en el cliente.
 *
 * El docente edita un borrador en este navegador y lo ve aplicado en sus propias audiencias.
 * Con cuenta, lo publica en su curso (ver cuenta.ts) y cada estudiante inscripto recibe esos
 * ajustes en `cursoAlumno`. Sin cuenta, todo queda en este navegador.
 */
/** Curso propio, en la cuenta del docente, al que se publican estos ajustes. */
export interface CursoDocente {
  id: string;
  nombre: string;
  codigo: string;
  /** Última publicación (ms); null si nunca se publicó. */
  publicado: number | null;
}

/** Curso en el que practica quien está inscripto: sus reglas rigen cuando no hay cátedra propia. */
export interface CursoAlumno {
  id: string;
  nombre: string;
  ajustes: AjustesCatedra | null;
  publicado: number | null;
}

interface EstadoCatedra {
  /** Borrador de la cátedra propia (docente). */
  ajustes: AjustesCatedra | null;
  cursoDocente: CursoDocente | null;
  cursoAlumno: CursoAlumno | null;
  activar: (curso?: string) => void;
  actualizar: (cambio: (a: AjustesCatedra) => void) => void;
  restablecer: (seccion: keyof Omit<AjustesCatedra, "version" | "curso" | "actualizado">) => void;
  desactivar: () => void;
}

export const useCatedra = create<EstadoCatedra>()(
  persist(
    (set) => ({
      ajustes: null,
      cursoDocente: null,
      cursoAlumno: null,
      activar: (curso) => set((s) => ({ ajustes: s.ajustes ?? ajustesBase(curso) })),
      actualizar: (cambio) =>
        set((s) => {
          const a = structuredClone(s.ajustes ?? ajustesBase());
          cambio(a);
          a.actualizado = Date.now();
          return { ajustes: a };
        }),
      restablecer: (seccion) =>
        set((s) => {
          if (!s.ajustes) return s;
          const base = ajustesBase(s.ajustes.curso);
          return { ajustes: { ...s.ajustes, [seccion]: base[seccion], actualizado: Date.now() } };
        }),
      desactivar: () => set({ ajustes: null, cursoDocente: null }),
    }),
    { name: "litigarg-catedra", version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);

/** Ajustes que rigen: los de la cátedra propia y, si no hay, los publicados en el curso del estudiante. */
function vigentes(s: Pick<EstadoCatedra, "ajustes" | "cursoAlumno">): AjustesCatedra | null {
  return s.ajustes ?? s.cursoAlumno?.ajustes ?? null;
}

/** El catálogo efectivo: la base del sistema con los ajustes que rigen. */
export function useCatalogo(): Catalogo {
  const ajustes = useCatedra(vigentes);
  return construirCatalogo(ajustes);
}

/** Fuera de React (acciones del store, manejadores). */
export function catalogoActual(): Catalogo {
  return construirCatalogo(vigentes(useCatedra.getState()));
}
