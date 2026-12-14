"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  actualizarHabilidad,
  actualizarPatrones,
  generarMisiones,
  habilidadesIniciales,
  patronesDeStats,
  type Habilidades,
  type Mision,
  type Patrones,
} from "./adaptativo";
import { CASOS } from "./casos";
import { segun } from "./edicion";
import { dimensionesDePaso, nombreEscena } from "./motor";
import { resumenTeoria } from "./teoria";
import { construirPasos } from "./procedimiento";
import { LOGROS, XP, actualizarElo, actualizarRacha, fuerosLitigados, hoy, nivelDe } from "./gamificacion";
import { rivalPorId } from "./npcs";
import type { Caso, Dimension, Evaluacion, Fuero, Modo, PatronId, ResumenSesion, Sesion } from "./types";

export type NivelInicial = "inicial" | "intermedio" | "avanzado" | "docente";

export interface Perfil {
  nombre: string;
  nivel: NivelInicial;
  fueros: Fuero[];
  creado: number;
  /** Perfil de muestra, con audiencias simuladas: se puede descartar para empezar uno propio. */
  ejemplo?: boolean;
}

export interface Ajustes {
  voz: boolean;
  sonido: boolean;
  modo: Modo;
  forzarDemo: boolean;
  /** Oculta el mentor durante la audiencia (las notas quedan para el informe). */
  mentorSilencioso?: boolean;
  /** La voz es la entrada principal del compositor. */
  modoOral?: boolean;
}

export interface Notificacion {
  id: string;
  tipo: "logro" | "nivel" | "mision" | "info";
  titulo: string;
  texto?: string;
}

interface Estado {
  perfil: Perfil | null;
  xp: number;
  elo: number;
  racha: { dias: number; ultima: string | null };
  habilidades: Habilidades;
  patrones: Patrones;
  logros: string[];
  vencidos: string[];
  historial: ResumenSesion[];
  casosIA: Caso[];
  sesiones: Record<string, Sesion>;
  misiones: { fecha: string; items: Mision[] } | null;
  ajustes: Ajustes;
  notificaciones: Notificacion[];
  citasTotales: number;
  tutorial: { hecho: boolean; estrellas: number };
  diagnosticoHecho: boolean;

  crearPerfil: (p: Omit<Perfil, "creado">) => void;
  reiniciar: () => void;
  /** Reemplaza el perfil por una estudiante de ejemplo con tres audiencias jugadas. */
  cargarEjemplo: () => Promise<void>;
  setAjustes: (a: Partial<Ajustes>) => void;
  guardarSesion: (s: Sesion) => void;
  borrarSesion: (id: string) => void;
  agregarCasoIA: (c: Caso) => void;
  sumarXp: (cantidad: number) => void;
  cerrarSesion: (s: Sesion, ev: Evaluacion, caso: Caso) => ResumenSesion;
  registrarDrill: (drill: "relampago" | "forma" | "norma", acierto: number, xp: number) => void;
  registrarEvento: (tipo: Mision["tipo"], param?: string, cantidad?: number) => void;
  asegurarMisiones: () => void;
  descartarNotificacion: (id: string) => void;
  notificar: (n: Omit<Notificacion, "id">) => void;
  otorgar: (logroId: string) => void;
  completarTutorial: (estrellas: number, xp: number) => void;
  aplicarDiagnostico: (r: { objeciones: number; forma: number; norma: number }) => void;
}

const nid = () => Math.random().toString(36).slice(2, 9);

const inicial = {
  perfil: null,
  xp: 0,
  elo: 900,
  racha: { dias: 0, ultima: null },
  habilidades: habilidadesIniciales("inicial"),
  patrones: {},
  logros: [],
  vencidos: [],
  historial: [],
  casosIA: [],
  sesiones: {},
  misiones: null,
  ajustes: { voz: false, sonido: true, modo: "guiado" as Modo, forzarDemo: false },
  notificaciones: [],
  citasTotales: 0,
  tutorial: { hecho: false, estrellas: 0 },
  diagnosticoHecho: false,
};

export const useStore = create<Estado>()(
  persist(
    (set, get) => {
      const otorgarLogro = (id: string, logros: string[]): string[] => {
        if (logros.includes(id)) return logros;
        const l = LOGROS.find((x) => x.id === id);
        if (l) get().notificar({ tipo: "logro", titulo: l.nombre, texto: l.descripcion });
        return [...logros, id];
      };

      const conXp = (xpAntes: number, xpDespues: number) => {
        const a = nivelDe(xpAntes).nivel;
        const b = nivelDe(xpDespues).nivel;
        if (b > a) get().notificar({ tipo: "nivel", titulo: `Nivel ${b}`, texto: "Subiste de nivel." });
      };

      return {
        ...inicial,

        crearPerfil: (p) => {
          const elo = p.nivel === "inicial" ? 800 : p.nivel === "intermedio" ? 950 : 1100;
          set({
            perfil: { ...p, creado: Date.now() },
            elo,
            habilidades: habilidadesIniciales(p.nivel),
            ajustes: { ...get().ajustes, modo: p.nivel === "inicial" || p.nivel === "intermedio" ? "guiado" : "competencia" },
          });
          get().asegurarMisiones();
        },

        reiniciar: () => set({ ...inicial }),

        cargarEjemplo: async () => {
          const { simularEstudiante, NOMBRE_EJEMPLO } = await import("./estudiante-ejemplo");
          const { voz, sonido } = get().ajustes;
          set({ ...inicial, ajustes: { ...inicial.ajustes, voz, sonido } });
          get().crearPerfil({ nombre: NOMBRE_EJEMPLO, nivel: "intermedio", fueros: ["laboral", "civil", "penal"] });
          const DIA = 86_400_000;
          const mediodia = new Date().setHours(12, 0, 0, 0);
          set({ perfil: { ...get().perfil!, ejemplo: true, creado: mediodia - 20 * DIA }, tutorial: { hecho: true, estrellas: 2 }, diagnosticoHecho: true, logros: ["juramento"], xp: 120 });
          // Se juegan con la lógica real de cierre (habilidades, puntaje, logros) y después se les pone su fecha.
          const fechas: Record<string, number> = {};
          for (const a of simularEstudiante(NOMBRE_EJEMPLO)) {
            const fecha = mediodia - a.diasAtras * DIA;
            get().cerrarSesion({ ...a.sesion, iniciada: fecha - 35 * 60_000 }, a.evaluacion, a.caso);
            fechas[a.sesion.id] = fecha;
          }
          const st = get();
          const ayer = new Date(mediodia - DIA);
          set({
            // El cierre no otorga el examen limpio (lo da la sala al terminar el directo): la tercera audiencia lo tuvo.
            logros: st.logros.includes("examen_limpio") ? st.logros : [...st.logros, "examen_limpio"],
            historial: st.historial.map((h) => (fechas[h.id] ? { ...h, fecha: fechas[h.id] } : h)),
            sesiones: Object.fromEntries(Object.entries(st.sesiones).map(([id, x]) => [id, fechas[id] ? { ...x, finalizada: fechas[id] } : x])),
            racha: { dias: 1, ultima: `${ayer.getFullYear()}-${String(ayer.getMonth() + 1).padStart(2, "0")}-${String(ayer.getDate()).padStart(2, "0")}` },
            misiones: null,
            notificaciones: [],
          });
          get().asegurarMisiones();
        },

        setAjustes: (a) => set({ ajustes: { ...get().ajustes, ...a } }),

        guardarSesion: (s) => {
          const sesiones = { ...get().sesiones, [s.id]: s };
          // Conservar solo las 12 sesiones más recientes.
          const ids = Object.values(sesiones)
            .sort((a, b) => b.iniciada - a.iniciada)
            .map((x) => x.id);
          for (const id of ids.slice(12)) delete sesiones[id];
          set({ sesiones });
        },

        borrarSesion: (id) => {
          const sesiones = { ...get().sesiones };
          delete sesiones[id];
          set({ sesiones });
        },

        agregarCasoIA: (c) => set({ casosIA: [c, ...get().casosIA].slice(0, 30) }),

        sumarXp: (cantidad) => {
          const antes = get().xp;
          set({ xp: antes + cantidad });
          conXp(antes, antes + cantidad);
        },

        cerrarSesion: (s, ev, caso) => {
          const st = get();
          // Una sesión se cierra una sola vez: un segundo cierre (otra pestaña, un flujo atrasado) no vuelve a sumar.
          const previo = st.sesiones[s.id]?.finalizada ? st.historial.find((h) => h.id === s.id) : undefined;
          if (previo) return previo;
          const rival = rivalPorId(s.rivalId);
          const escena = s.tipo === "escena" && s.escena !== undefined;
          const pasoEscena = escena ? construirPasos(caso)[s.escena!] : null;
          const ejercitadas = pasoEscena ? dimensionesDePaso(pasoEscena, s.parte) : null;
          // En una escena solo cuentan las dimensiones que se ejercitaron.
          const evaluadas = ejercitadas ? ev.dimensiones.filter((d) => ejercitadas.includes(d.id)) : ev.dimensiones;
          const promedio = evaluadas.reduce((a, d) => a + d.puntaje, 0) / Math.max(1, evaluadas.length);
          const puntaje = Math.round(((promedio - 1) / 4) * 100);
          // En penal no hay fallo parcial: la duda absuelve (por si la IA devolviera "parcial").
          const decidido = !escena && caso.fuero === "penal" && ev.sentencia.resultado === "parcial" ? "B" : ev.sentencia.resultado;
          const fallo = decidido === "parcial" ? 0.5 : decidido === s.parte ? 1 : 0;
          const resultado: ResumenSesion["resultado"] = escena
            ? puntaje >= 60 ? "victoria" : puntaje >= 35 ? "empate" : "derrota"
            : fallo === 1 ? "victoria" : fallo === 0 ? "derrota" : "empate";
          // Las escenas son práctica: no mueven el puntaje de litigante.
          const eloDespues = escena ? st.elo : actualizarElo(st.elo, rival.elo, fallo, puntaje / 100);

          const xpGanado = escena
            ? s.medidores.xp + 30 + Math.round(puntaje * 0.4)
            : s.medidores.xp +
              XP.audienciaCompleta +
              Math.round(puntaje * 1.2) +
              (resultado === "victoria" ? XP.victoria : resultado === "empate" ? XP.empate : 0);

          // Habilidades
          const habilidades = { ...st.habilidades };
          for (const d of evaluadas) {
            habilidades[d.id as Dimension] = actualizarHabilidad(habilidades[d.id as Dimension], (d.puntaje - 1) * 25);
          }

          // Patrones que los rivales aprenden
          const observados = Array.from(new Set<PatronId>([...patronesDeStats(s.stats), ...ev.patrones]));
          const patrones = actualizarPatrones(st.patrones, observados);

          const resumen: ResumenSesion = {
            id: s.id,
            casoId: s.casoId,
            caratula: caso.caratula,
            fuero: caso.fuero,
            parte: s.parte,
            rivalId: s.rivalId,
            resultado,
            puntaje,
            xp: xpGanado,
            eloAntes: st.elo,
            eloDespues,
            fecha: Date.now(),
            tipo: escena ? "escena" : "completa",
            escenaNombre: pasoEscena ? nombreEscena(caso, pasoEscena, s.parte) : undefined,
            teoria: escena ? undefined : resumenTeoria(caso, s.parte, s.acta, s.plan),
            dimensiones: Object.fromEntries(evaluadas.map((d) => [d.id, d.puntaje])),
            patrones: observados,
          };
          const historial = [resumen, ...st.historial].slice(0, 100);

          // Logros
          let logros = st.logros;
          if (!escena) logros = otorgarLogro("primera_audiencia", logros);
          if (!escena && resultado === "victoria") logros = otorgarLogro("primera_victoria", logros);
          if (s.stats.objecionesAcertadas >= 3) logros = otorgarLogro("ojo_de_halcon", logros);
          if (s.medidores.credibilidad >= 85) logros = otorgarLogro("credibilidad_intacta", logros);
          if (!escena && resultado === "victoria" && rival.elo - st.elo >= 200) logros = otorgarLogro("matagigantes", logros);
          if (!escena && resultado === "victoria" && rival.id === "lascano") logros = otorgarLogro("invicto_vencido", logros);
          if (fuerosLitigados(historial).size >= 3) logros = otorgarLogro("tres_fueros", logros);
          const citasTotales = st.citasTotales + s.stats.citasVerificadas;
          if (citasTotales >= 10) logros = otorgarLogro("cita_precisa", logros);

          const racha = actualizarRacha(st.racha);
          if (racha.dias >= 3) logros = otorgarLogro("constancia", logros);
          if (racha.dias >= 7) logros = otorgarLogro("disciplina", logros);

          const vencidos = !escena && resultado === "victoria" && !st.vencidos.includes(rival.id) ? [...st.vencidos, rival.id] : st.vencidos;

          const xpAntes = st.xp;
          set({
            xp: xpAntes + xpGanado,
            elo: eloDespues,
            habilidades,
            patrones,
            historial,
            logros,
            racha,
            vencidos,
            citasTotales,
            sesiones: { ...st.sesiones, [s.id]: { ...s, evaluacion: ev, finalizada: Date.now() } },
          });
          conXp(xpAntes, xpAntes + xpGanado);

          if (!escena) {
            get().registrarEvento("audiencia_fuero", caso.fuero);
            if (resultado === "victoria") get().registrarEvento("victoria");
          }
          return resumen;
        },

        registrarDrill: (drill, acierto, xp) => {
          const st = get();
          const habilidades = { ...st.habilidades };
          const dim: Dimension[] = drill === "relampago" ? ["objeciones"] : drill === "forma" ? ["directo", "contra"] : ["fundamentacion"];
          for (const d of dim) habilidades[d] = actualizarHabilidad(habilidades[d], acierto * 100, 0.15);
          let logros = st.logros;
          if (drill === "relampago" && acierto >= 0.8) logros = otorgarLogro("reflejos", logros);
          const racha = actualizarRacha(st.racha);
          if (racha.dias >= 3) logros = otorgarLogro("constancia", logros);
          if (racha.dias >= 7) logros = otorgarLogro("disciplina", logros);
          set({ habilidades, logros, racha, xp: st.xp + xp });
          conXp(st.xp, st.xp + xp);
          if (acierto >= 0.7) get().registrarEvento("drill", drill);
        },

        registrarEvento: (tipo, param, cantidad = 1) => {
          get().asegurarMisiones();
          const m = get().misiones;
          if (!m) return;
          let ganado = 0;
          const items = m.items.map((it) => {
            if (it.completada || it.tipo !== tipo || (it.param && it.param !== param)) return it;
            const progreso = Math.min(it.meta, it.progreso + cantidad);
            const completada = progreso >= it.meta;
            if (completada) {
              ganado += it.xp;
              get().notificar({ tipo: "mision", titulo: "Misión cumplida", texto: `${it.texto} (+${it.xp} XP)` });
            }
            return { ...it, progreso, completada };
          });
          set({ misiones: { ...m, items } });
          if (ganado) get().sumarXp(ganado);
        },

        asegurarMisiones: () => {
          const st = get();
          if (!st.perfil) return;
          if (!st.misiones || st.misiones.fecha !== hoy()) {
            set({ misiones: generarMisiones(st.habilidades, st.historial, st.perfil.fueros) });
          }
        },

        otorgar: (logroId) => set({ logros: otorgarLogro(logroId, get().logros) }),

        completarTutorial: (estrellas, xp) => {
          const st = get();
          const antes = st.xp;
          set({
            tutorial: { hecho: true, estrellas: Math.max(estrellas, st.tutorial?.estrellas ?? 0) },
            logros: otorgarLogro("juramento", st.logros),
            xp: st.tutorial?.hecho ? antes : antes + xp,
            racha: actualizarRacha(st.racha),
          });
          if (!st.tutorial?.hecho) conXp(antes, antes + xp);
        },

        aplicarDiagnostico: (r) => {
          const st = get();
          const habilidades = { ...st.habilidades };
          const valor = (p: number) => Math.round(20 + p * 65);
          habilidades.objeciones = { valor: valor(r.objeciones), n: 1 };
          habilidades.directo = { valor: valor(r.forma), n: 1 };
          habilidades.contra = { valor: valor(r.forma), n: 1 };
          habilidades.fundamentacion = { valor: valor(r.norma), n: 1 };
          const global = (r.objeciones + r.forma + r.norma) / 3;
          const elo = st.historial.length ? st.elo : Math.round(Math.max(750, Math.min(1250, st.elo + (global - 0.5) * 240)));
          set({ habilidades, elo, diagnosticoHecho: true, misiones: generarMisiones(habilidades, st.historial, st.perfil?.fueros ?? []) });
          get().notificar({ tipo: "info", titulo: "Perfil calibrado", texto: "Ajustamos tus habilidades y tu primer rival según el diagnóstico." });
        },
        descartarNotificacion: (id) => set({ notificaciones: get().notificaciones.filter((n) => n.id !== id) }),
        notificar: (n) => set({ notificaciones: [...get().notificaciones, { ...n, id: nid() }].slice(-5) }),
      };
    },
    {
      // Cada edición guarda aparte en el navegador: LitigARG en "litigarg" y LitigaSV en "litigarg-sv".
      name: segun("litigarg", "litigarg-sv"),
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const { notificaciones: _n, ...resto } = s;
        void _n;
        return resto;
      },
    },
  ),
);

export function todosLosCasos(casosIA: Caso[]): Caso[] {
  return [...CASOS, ...casosIA];
}
