"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { alHablar } from "@/lib/efectos";
import type { EstadoTestigo, Testigo, TipoGesto } from "@/lib/types";
import { esFemenina } from "./estrado";

/**
 * Escena del estrado: el testigo dibujado en su banco, con la cara y el cuerpo según cómo está (sereno, nervioso,
 * a la defensiva…). Parpadea, respira, mira a quien le pregunta, mueve la boca mientras responde y, antes de
 * contestar una pregunta que lo incomoda, hace la seña que el acta deja escrita.
 *
 * La animación es propia (requestAnimationFrame sobre unos pocos números): corre solo mientras algo se mueve,
 * y con «reducir movimiento» el testigo cambia de expresión sin animaciones de fondo.
 */

/** -1: hacia la mesa de la contraparte (izquierda); 1: hacia la mesa de la persona (derecha). */
export type Lado = -1 | 0 | 1;

/* ---------------- Apariencia: sale del testigo y es siempre la misma ---------------- */

function semilla(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const PIELES: [string, string][] = [
  ["#f2d5bd", "#dfb595"],
  ["#e7ba95", "#cf9c75"],
  ["#cd936b", "#b27851"],
  ["#a26d49", "#885637"],
  ["#764c33", "#5f3b27"],
];
const PELOS = ["#211a16", "#3a2a1f", "#5b3b25", "#86592f", "#2c2420"];
const CANAS = ["#8f8c88", "#b8b4ad"];
const ROPAS = ["#1f3b63", "#4b515a", "#6b2f3a", "#2f5a4a", "#6e5f4b", "#3f4a7a"];

type Peinado = "larga" | "melena" | "rodete" | "corto" | "raya" | "calvo" | "rulos";

interface Apariencia {
  piel: string;
  sombra: string;
  pelo: string;
  ropa: string;
  camisa: string;
  peinado: Peinado;
  anteojos: boolean;
  barba: "no" | "bigote" | "barba";
  uniforme: "no" | "policia" | "guardapolvo";
}

function apariencia(t: Testigo): Apariencia {
  const h = semilla(`${t.id}:${t.nombre}`);
  const de = <T,>(lista: readonly T[], corrimiento: number) => lista[(h >>> corrimiento) % lista.length];
  const femenina = esFemenina(t);
  const [piel, sombra] = de(PIELES, 0);
  const ocupacion = t.ocupacion.toLowerCase();
  const uniforme = /polic|agente|gendarm|guardia|vigilad|custodi|prefect|sargent|cabo\b/.test(ocupacion)
    ? "policia"
    : /m[eé]dic|enfermer|param[eé]dic|bioqu|odont|farmac[eé]ut/.test(ocupacion)
      ? "guardapolvo"
      : "no";
  const peinado: Peinado = femenina
    ? de(["larga", "melena", "rodete", "larga"] as const, 3)
    : t.edad >= 45 && (h >>> 5) % 3 === 0
      ? "calvo"
      : de(["corto", "raya", "rulos", "corto"] as const, 7);
  return {
    piel,
    sombra,
    pelo: t.edad >= 58 ? de(CANAS, 9) : de(PELOS, 11),
    ropa: uniforme === "policia" ? "#1c2a48" : uniforme === "guardapolvo" ? "#f3f2ee" : de(ROPAS, 13),
    camisa: uniforme === "policia" ? "#c9d4e6" : uniforme === "guardapolvo" ? "#9fb6cf" : "#f6f3ec",
    peinado,
    anteojos: (h >>> 17) % (t.edad >= 50 ? 2 : 4) === 0,
    barba: femenina ? "no" : de(["no", "no", "bigote", "barba"] as const, 19),
    uniforme,
  };
}

/* ---------------- Expresiones ---------------- */

/** Boca: altura de las comisuras, del labio superior y del inferior (mismo trazo para poder interpolar). */
type Boca = [number, number, number];
const BOCA = {
  neutra: [10.4, 10.0, 11.3] as Boca,
  sonrisa: [9.7, 10.9, 12.7] as Boca,
  triste: [11.4, 10.0, 10.9] as Boca,
  apretada: [10.6, 10.4, 10.9] as Boca,
  abierta: [10.3, 9.1, 13.8] as Boca,
};

interface Expresion {
  /** Cejas: cuánto baja el extremo interior y el exterior (negativo sube). */
  cejaIn: number;
  cejaOut: number;
  boca: Boca;
  rubor: number;
  mirY: number;
  brazos: number;
}

const EXPRESION: Record<EstadoTestigo, Expresion> = {
  sereno: { cejaIn: 0, cejaOut: 0, boca: BOCA.neutra, rubor: 0, mirY: 0, brazos: 0 },
  seguro: { cejaIn: -0.4, cejaOut: -0.5, boca: BOCA.sonrisa, rubor: 0, mirY: -0.1, brazos: 0 },
  nervioso: { cejaIn: -1.8, cejaOut: 0.7, boca: BOCA.apretada, rubor: 0.22, mirY: 0.2, brazos: 0 },
  incómodo: { cejaIn: -1.3, cejaOut: 0.9, boca: BOCA.triste, rubor: 0.4, mirY: 0.6, brazos: 0 },
  "a la defensiva": { cejaIn: 1.5, cejaOut: -0.5, boca: BOCA.apretada, rubor: 0.12, mirY: 0, brazos: 1 },
  hostil: { cejaIn: 2.3, cejaOut: -0.9, boca: BOCA.triste, rubor: 0.25, mirY: -0.1, brazos: 1 },
};

/* ---------------- Pose animada ---------------- */

interface Pose {
  cabezaX: number;
  cabezaY: number;
  cabezaRot: number;
  mirX: number;
  mirY: number;
  cejaIn: number;
  cejaOut: number;
  bocaC: number;
  bocaA: number;
  bocaB: number;
  parpado: number;
  rubor: number;
  manoX: number;
  manoY: number;
  cuerpoX: number;
  cuerpoY: number;
  brazos: number;
}
type Clave = keyof Pose;

/** Velocidad de cada valor: el parpadeo y la boca son rápidos; la cabeza, más lenta. */
const VELOCIDAD: Record<Clave, number> = {
  cabezaX: 7,
  cabezaY: 9,
  cabezaRot: 7,
  mirX: 14,
  mirY: 14,
  cejaIn: 9,
  cejaOut: 9,
  bocaC: 26,
  bocaA: 26,
  bocaB: 26,
  parpado: 45,
  rubor: 3,
  manoX: 8,
  manoY: 8,
  cuerpoX: 8,
  cuerpoY: 8,
  brazos: 6,
};
const CLAVES = Object.keys(VELOCIDAD) as Clave[];

/** Cuánto dura cada seña (ms). */
const DURACION: Record<TipoGesto, number> = { cuello: 1700, desvia: 1500, duda: 1800, mira_abogado: 1300, acomoda: 1400, brazos: 1400 };

interface Situacion {
  estado: EstadoTestigo;
  mira: Lado;
  ladoPropio: Lado;
  hablando: boolean;
  gesto: { tipo: TipoGesto; inicio: number } | null;
  parpadeoHasta: number;
  dardo: { x: number; y: number };
  reducir: boolean;
}

function poseQuieta(estado: EstadoTestigo): Pose {
  const e = EXPRESION[estado];
  return {
    cabezaX: 0,
    cabezaY: 0,
    cabezaRot: 0,
    mirX: 0,
    mirY: e.mirY,
    cejaIn: e.cejaIn,
    cejaOut: e.cejaOut,
    bocaC: e.boca[0],
    bocaA: e.boca[1],
    bocaB: e.boca[2],
    parpado: 1,
    rubor: e.rubor,
    manoX: 0,
    manoY: 0,
    cuerpoX: 0,
    cuerpoY: 0,
    brazos: e.brazos,
  };
}

/** Sube rápido, se sostiene y vuelve: 0 → 1 → 0 a lo largo de la seña. */
function envolvente(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.22) return t / 0.22;
  if (t < 0.72) return 1;
  return 1 - (t - 0.72) / 0.28;
}

const mezclar = (a: number, b: number, k: number) => a + (b - a) * k;

/** La pose a la que tiende el testigo en este instante. */
function objetivo(s: Situacion, ahora: number): Pose {
  const p = poseQuieta(s.estado);
  // Escucha mirando hacia quien le pregunta.
  if (s.mira && !s.hablando) {
    p.mirX = s.mira * 0.9;
    p.cabezaRot = s.mira * 3;
    p.cabezaX = s.mira * 0.8;
  }
  // El nervioso no sostiene la mirada.
  p.mirX += s.dardo.x;
  p.mirY += s.dardo.y;
  if (s.hablando && !s.reducir) {
    // Sílabas: la boca se abre y se cierra con un ritmo irregular; la cabeza acompaña apenas.
    const apertura = Math.max(0, Math.sin(ahora / 62) * 0.55 + Math.sin(ahora / 151) * 0.45);
    p.bocaC = mezclar(BOCA.neutra[0], BOCA.abierta[0], apertura);
    p.bocaA = mezclar(BOCA.neutra[1], BOCA.abierta[1], apertura);
    p.bocaB = mezclar(BOCA.neutra[2], BOCA.abierta[2], apertura);
    p.cabezaY = Math.sin(ahora / 210) * 0.5;
    p.mirX *= 0.3;
  }
  if (s.gesto) {
    const t = (ahora - s.gesto.inicio) / DURACION[s.gesto.tipo];
    const k = envolvente(t);
    const lejos = s.mira || 1;
    switch (s.gesto.tipo) {
      case "cuello":
        p.manoX = mezclar(p.manoX, 12, k);
        p.manoY = mezclar(p.manoY, -19, k);
        p.mirY = mezclar(p.mirY, 1, k);
        p.mirX = mezclar(p.mirX, 0, k);
        p.cabezaRot = mezclar(p.cabezaRot, -7, k);
        break;
      case "desvia":
        p.mirX = mezclar(p.mirX, -lejos * 1.1, k);
        p.mirY = mezclar(p.mirY, 1, k);
        p.cabezaRot = mezclar(p.cabezaRot, -lejos * 10, k);
        p.cabezaX = mezclar(p.cabezaX, -lejos * 3.5, k);
        p.cabezaY = mezclar(p.cabezaY, 1.5, k);
        break;
      case "duda":
        p.mirX = mezclar(p.mirX, 0.9, k);
        p.mirY = mezclar(p.mirY, -1.1, k);
        p.cabezaRot = mezclar(p.cabezaRot, 10, k);
        p.cabezaX = mezclar(p.cabezaX, 1.5, k);
        p.bocaC = mezclar(p.bocaC, BOCA.apretada[0], k);
        p.bocaA = mezclar(p.bocaA, BOCA.apretada[1], k);
        p.bocaB = mezclar(p.bocaB, BOCA.apretada[2], k);
        p.cejaOut = mezclar(p.cejaOut, -1.2, k);
        break;
      case "mira_abogado": {
        const hacia = s.ladoPropio || -1;
        p.mirX = mezclar(p.mirX, hacia * 1.2, k);
        p.mirY = mezclar(p.mirY, 0, k);
        p.cabezaRot = mezclar(p.cabezaRot, hacia * 12, k);
        p.cabezaX = mezclar(p.cabezaX, hacia * 4.5, k);
        break;
      }
      case "acomoda":
        p.cuerpoX = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI * 3) * 5 * (1 - Math.min(1, t));
        p.cuerpoY = mezclar(0, -3.5, k);
        p.cabezaRot = mezclar(p.cabezaRot, -5, k);
        p.manoY = mezclar(p.manoY, -4, k);
        p.mirY = mezclar(p.mirY, 0.8, k);
        break;
      case "brazos":
        p.brazos = Math.max(p.brazos, k > 0 ? 1 : 0);
        p.cabezaY = mezclar(p.cabezaY, -1.5, k);
        p.cabezaRot = mezclar(p.cabezaRot, -4, k);
        break;
    }
  }
  if (ahora < s.parpadeoHasta) p.parpado = 0.08;
  return p;
}

const dBoca = (c: number, a: number, b: number) => `M-5.2 ${c} Q0 ${a} 5.2 ${c} Q0 ${b} -5.2 ${c} Z`;
const dCeja = (lado: -1 | 1, adentro: number, afuera: number) =>
  `M${lado * 11.2} ${-8.2 + afuera} Q${lado * 7.4} ${-10.6 + (adentro + afuera) / 2} ${lado * 3.4} ${-8.8 + adentro}`;

/* ---------------- Componente ---------------- */

export function EscenaTestigo({
  testigo,
  estado,
  gesto,
  mira,
  ladoPropio,
  respuesta,
  voz,
  etiqueta,
}: {
  testigo: Testigo;
  estado: EstadoTestigo;
  /** Seña pedida por la sala: se repite cada vez que cambia la clave. */
  gesto: { tipo: TipoGesto; clave: string } | null;
  mira: Lado;
  /** Dónde está sentado quien lo ofreció como testigo (a quien busca con la mirada). */
  ladoPropio: Lado;
  /** La respuesta que acaba de dar: mueve la boca mientras la dice. */
  respuesta: { id: string; texto: string } | null;
  /** La voz está encendida: la boca sigue a la voz real en lugar de un tiempo estimado. */
  voz: boolean;
  etiqueta: string;
}) {
  const reducir = useReducedMotion() ?? false;
  const a = useMemo(() => apariencia(testigo), [testigo]);
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [pose, setPose] = useState<Pose>(() => poseQuieta(estado));

  const actual = useRef<Pose>(pose);
  const situacion = useRef<Situacion>({
    estado,
    mira,
    ladoPropio,
    hablando: false,
    gesto: null,
    parpadeoHasta: 0,
    dardo: { x: 0, y: 0 },
    reducir,
  });
  const cuadro = useRef<number | null>(null);

  /** Arranca la animación si estaba quieta; se detiene sola cuando todo llegó a destino. */
  const despertar = useCallback(() => {
    if (cuadro.current !== null) return;
    let previo = performance.now();
    const paso = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - previo) / 1000);
      previo = ahora;
      const s = situacion.current;
      const meta = objetivo(s, ahora);
      const siguiente = { ...actual.current };
      let quieto = true;
      for (const k of CLAVES) {
        const d = meta[k] - siguiente[k];
        if (Math.abs(d) > 0.004) quieto = false;
        siguiente[k] = s.reducir && k !== "parpado" ? meta[k] : siguiente[k] + d * (1 - Math.exp(-dt * VELOCIDAD[k]));
      }
      actual.current = siguiente;
      setPose(siguiente);
      const gestoVivo = s.gesto !== null && ahora - s.gesto.inicio < DURACION[s.gesto.tipo];
      if (s.gesto && !gestoVivo) s.gesto = null;
      if (quieto && !gestoVivo && !s.hablando && ahora >= s.parpadeoHasta) {
        cuadro.current = null;
        return;
      }
      cuadro.current = requestAnimationFrame(paso);
    };
    cuadro.current = requestAnimationFrame(paso);
  }, []);

  useEffect(
    () => () => {
      if (cuadro.current !== null) cancelAnimationFrame(cuadro.current);
      cuadro.current = null;
    },
    [],
  );

  // Estado, mirada y preferencia de movimiento.
  useEffect(() => {
    Object.assign(situacion.current, { estado, mira, ladoPropio, reducir });
    despertar();
  }, [estado, mira, ladoPropio, reducir, despertar]);

  // La seña: cada clave nueva la dispara una vez.
  const claveGesto = gesto?.clave;
  const tipoGesto = gesto?.tipo;
  useEffect(() => {
    if (!claveGesto || !tipoGesto) return;
    situacion.current.gesto = { tipo: tipoGesto, inicio: performance.now() };
    despertar();
  }, [claveGesto, tipoGesto, despertar]);

  // Parpadeo: más seguido si está nervioso.
  useEffect(() => {
    if (reducir) return;
    let t: ReturnType<typeof setTimeout>;
    const programar = () => {
      const inquieto = situacion.current.estado === "nervioso" || situacion.current.estado === "incómodo";
      const espera = inquieto ? 900 + Math.random() * 1500 : 2200 + Math.random() * 3200;
      t = setTimeout(() => {
        situacion.current.parpadeoHasta = performance.now() + 130;
        despertar();
        programar();
      }, espera);
    };
    programar();
    return () => clearTimeout(t);
  }, [reducir, despertar]);

  // El nervioso o incómodo desvía la mirada a cada rato: es su línea de base, no una seña.
  useEffect(() => {
    if (reducir || (estado !== "nervioso" && estado !== "incómodo")) return;
    let t: ReturnType<typeof setTimeout>;
    const programar = () => {
      t = setTimeout(
        () => {
          situacion.current.dardo = { x: (Math.random() - 0.5) * 1.2, y: (Math.random() - 0.3) * 0.6 };
          despertar();
          t = setTimeout(() => {
            situacion.current.dardo = { x: 0, y: 0 };
            despertar();
            programar();
          }, 380 + Math.random() * 300);
        },
        1200 + Math.random() * 1600,
      );
    };
    programar();
    const s = situacion.current;
    return () => {
      clearTimeout(t);
      s.dardo = { x: 0, y: 0 };
    };
  }, [estado, reducir, despertar]);

  // Con voz, la boca sigue a la voz real del testigo.
  useEffect(() => {
    if (!voz) return;
    return alHablar((rol, hablando) => {
      if (rol !== "testigo") return;
      situacion.current.hablando = hablando;
      despertar();
    });
  }, [voz, despertar]);

  // Sin voz, la boca se mueve el tiempo que llevaría decir la respuesta.
  const idRespuesta = respuesta?.id;
  const palabras = respuesta ? respuesta.texto.split(/\s+/).length : 0;
  useEffect(() => {
    if (voz || !idRespuesta) return;
    const s = situacion.current;
    s.hablando = true;
    despertar();
    const t = setTimeout(
      () => {
        s.hablando = false;
        despertar();
      },
      Math.min(6000, Math.max(1200, palabras * 300)),
    );
    return () => {
      clearTimeout(t);
      s.hablando = false;
    };
  }, [idRespuesta, palabras, voz, despertar]);

  const p = pose;
  const larga = a.peinado === "larga" || a.peinado === "melena";
  const brazos = Math.min(1, Math.max(0, p.brazos));
  // Mano derecha del testigo (a la izquierda de la imagen): es la que va al cuello.
  const manoD = { x: 84 + p.manoX, y: 101 + p.manoY };
  const manoI = { x: 116, y: 101 + Math.min(0, p.manoY) * 0.4 };
  const piel = a.piel;
  const nervioso = estado === "nervioso" || estado === "incómodo";

  return (
    <svg viewBox="16 20 168 112" className="h-full w-full" role="img" aria-label={etiqueta}>
      <style>{`
        .r${id}{animation:r${id} 3.8s ease-in-out infinite}
        @keyframes r${id}{0%,100%{transform:translateY(0)}50%{transform:translateY(-0.7px)}}
        .g${id}{animation:g${id} 2.4s ease-in infinite}
        @keyframes g${id}{0%{transform:translateY(0);opacity:0}15%{opacity:1}80%{opacity:1}100%{transform:translateY(7px);opacity:0}}
        @media (prefers-reduced-motion: reduce){.r${id},.g${id}{animation:none}}
      `}</style>
      <defs>
        <radialGradient id={`luz${id}`} cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor="#fff7e8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fff7e8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sala: pared, boiserie y luz sobre el estrado */}
      <rect x="0" y="0" width="200" height="140" fill="#e9e1d2" />
      <rect x="0" y="66" width="200" height="74" fill="#c39a71" />
      <path d="M0 66 H200" stroke="#a57a52" strokeWidth="2" />
      {[34, 72, 128, 166].map((x) => (
        <rect key={x} x={x - 13} y="72" width="26" height="40" rx="1.5" fill="none" stroke="#b28962" strokeWidth="1" />
      ))}
      <ellipse cx="100" cy="62" rx="70" ry="52" fill={`url(#luz${id})`} />

      {/* Testigo */}
      <g transform={`translate(${p.cuerpoX} ${p.cuerpoY})`}>
        <g className={reducir ? undefined : `r${id}`}>
          {/* Pelo largo, detrás de los hombros */}
          {larga && (
            <g transform={`translate(${100 + p.cabezaX} ${62 + p.cabezaY}) rotate(${p.cabezaRot} 0 18)`}>
              <path
                d={a.peinado === "larga" ? "M-19.5 -4 C-22 -25 22 -25 19.5 -4 L22 33 Q0 39 -22 33 Z" : "M-20 -3 C-21.5 -25 21.5 -25 20 -3 L20.5 17 Q0 23 -20.5 17 Z"}
                fill={a.pelo}
              />
            </g>
          )}
          {/* Torso */}
          <path d="M57 114 C57 97 67 90 84 88 L116 88 C133 90 143 97 143 114 Z" fill={a.ropa} />
          <path d="M90 88 L100 102 L110 88 Z" fill={a.camisa} />
          {a.uniforme === "policia" && (
            <>
              <path d="M98.6 92 L101.4 92 L102 104 L100 106 L98 104 Z" fill="#1a1f2e" />
              <path d="M121 95 l3 -1.5 l3 1.5 l-0.6 3.4 l-2.4 1.6 l-2.4 -1.6 Z" fill="#d6b25a" />
            </>
          )}
          {a.uniforme !== "policia" && (
            <path d="M90 88 L95.5 103 L88 96 M110 88 L104.5 103 L112 96" fill="none" stroke="rgb(0 0 0 / 0.16)" strokeWidth="1" />
          )}
          {/* Cuello */}
          <path d="M93.5 76 L93.5 90 Q100 94.5 106.5 90 L106.5 76 Z" fill={a.sombra} />

          {/* Cabeza */}
          <g transform={`translate(${100 + p.cabezaX} ${62 + p.cabezaY}) rotate(${p.cabezaRot} 0 18)`}>
            {a.peinado === "rodete" && <circle cx="0" cy="-22" r="7.5" fill={a.pelo} />}
            {a.peinado === "rulos" &&
              [-15, -9, -2, 5, 12, 16].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? -19 : -16} r="5.2" fill={a.pelo} />)}
            <ellipse cx="-17.4" cy="1.5" rx="3.2" ry="4.6" fill={a.sombra} />
            <ellipse cx="17.4" cy="1.5" rx="3.2" ry="4.6" fill={a.sombra} />
            <ellipse cx="0" cy="0" rx="17" ry="20.5" fill={piel} />
            <Pelo peinado={a.peinado} color={a.pelo} />

            {/* Rubor */}
            <ellipse cx="-10.2" cy="5.6" rx="3.6" ry="2.1" fill="#e5806f" opacity={p.rubor} />
            <ellipse cx="10.2" cy="5.6" rx="3.6" ry="2.1" fill="#e5806f" opacity={p.rubor} />

            {/* Ojos */}
            {([-1, 1] as const).map((lado) => (
              <g key={lado} transform={`translate(${lado * 7} -1) scale(1 ${p.parpado}) translate(${-lado * 7} 1)`}>
                <ellipse cx={lado * 7} cy="-1" rx="3.7" ry="2.8" fill="#fbfaf6" />
                <circle cx={lado * 7 + p.mirX * 1.8} cy={-1 + p.mirY * 1.1} r="1.85" fill="#2b211b" />
              </g>
            ))}
            {/* Cejas */}
            {([-1, 1] as const).map((lado) => (
              <path key={lado} d={dCeja(lado, p.cejaIn, p.cejaOut)} fill="none" stroke={a.peinado === "calvo" ? "#4a3a30" : a.pelo} strokeWidth="1.9" strokeLinecap="round" />
            ))}
            {/* Nariz y boca */}
            <path d="M0 -0.5 Q2.3 5.4 0 6.6" fill="none" stroke={a.sombra} strokeWidth="1.2" strokeLinecap="round" />
            {a.barba === "barba" && (
              <path d="M-16 3 C-15 18 -6 22 0 22 C6 22 15 18 16 3 C12 12 6 14.5 0 14.5 C-6 14.5 -12 12 -16 3 Z" fill={a.pelo} opacity="0.92" />
            )}
            <path d={dBoca(p.bocaC, p.bocaA, p.bocaB)} fill="#8a3d36" />
            {a.barba !== "no" && <path d="M-6.4 8.4 Q0 5.6 6.4 8.4 Q0 9.4 -6.4 8.4 Z" fill={a.pelo} />}
            {a.anteojos && (
              <g fill="none" stroke="#2a2a2a" strokeWidth="1.1">
                <rect x="-12.4" y="-5.2" width="10" height="8" rx="2.6" />
                <rect x="2.4" y="-5.2" width="10" height="8" rx="2.6" />
                <path d="M-2.4 -1.6 Q0 -3 2.4 -1.6" />
              </g>
            )}
            {/* Gota de sudor: el nerviosismo de base */}
            {nervioso && !reducir && (
              <g className={`g${id}`}>
                <path d="M15.6 -5 C17.3 -2.3 17.7 -0.9 15.6 0.1 C13.5 -0.9 13.9 -2.3 15.6 -5 Z" fill="#cfe9f5" stroke="#8cc4dc" strokeWidth="0.6" />
              </g>
            )}
          </g>
        </g>

        {/* Estrado: baranda y frente de madera */}
        <rect x="32" y="104" width="136" height="40" fill="#7d5232" />
        <rect x="42" y="110" width="116" height="30" rx="1.5" fill="none" stroke="#6a4429" strokeWidth="1.2" />
        <rect x="28" y="99" width="144" height="7.5" rx="2.5" fill="#9a6a43" />
        <path d="M30 100.4 H170" stroke="#b5835a" strokeWidth="0.9" />

        {/* Brazos: apoyados en la baranda o cruzados */}
        <g opacity={1 - brazos}>
          <path d={`M66 97 Q74 ${99 + p.manoY * 0.3} ${manoD.x - 3} ${manoD.y}`} fill="none" stroke={a.ropa} strokeWidth="9" strokeLinecap="round" />
          <ellipse cx={manoD.x} cy={manoD.y} rx="5" ry="3.6" fill={piel} />
          <path d={`M134 97 Q126 99 ${manoI.x + 3} ${manoI.y}`} fill="none" stroke={a.ropa} strokeWidth="9" strokeLinecap="round" />
          <ellipse cx={manoI.x} cy={manoI.y} rx="5" ry="3.6" fill={piel} />
        </g>
        {brazos > 0.01 && (
          <g opacity={brazos}>
            <path d="M66 98 Q98 106 125 94" fill="none" stroke={a.ropa} strokeWidth="9.5" strokeLinecap="round" />
            <path d="M134 98 Q102 106 75 94" fill="none" stroke={a.ropa} strokeWidth="9.5" strokeLinecap="round" />
            <path d="M66 98 Q98 106 125 94 M134 98 Q102 106 75 94" fill="none" stroke="rgb(0 0 0 / 0.18)" strokeWidth="0.8" />
            <ellipse cx="126.5" cy="93.4" rx="3.8" ry="3" fill={piel} />
            <ellipse cx="73.5" cy="93.4" rx="3.8" ry="3" fill={piel} />
          </g>
        )}
      </g>

      {/* Micrófono */}
      <path d="M152 99 L152 91 Q152 84 141 82" fill="none" stroke="#2d2d2d" strokeWidth="1.5" />
      <ellipse cx="138.6" cy="81.6" rx="3.4" ry="2.3" fill="#1f1f1f" transform="rotate(-12 138.6 81.6)" />
      <rect x="148" y="97.2" width="8" height="2.4" rx="1" fill="#2d2d2d" />
    </svg>
  );
}

function Pelo({ peinado, color }: { peinado: Peinado; color: string }) {
  switch (peinado) {
    case "larga":
    case "melena":
      return <path d="M-17.6 -5 C-16.5 -21 -3 -25.5 6 -22 C14 -19.5 18.4 -12.5 17.8 -3 C13 -12.5 5 -15 -3.5 -13.5 C-10 -12.4 -14.4 -9.4 -17.6 -5 Z" fill={color} />;
    case "rodete":
      return <path d="M-17.3 -4.5 C-16.5 -22 16.5 -22 17.3 -4.5 C12 -13.5 -12 -13.5 -17.3 -4.5 Z" fill={color} />;
    case "corto":
      return <path d="M-17.4 -3.5 C-18.2 -20.5 -6 -25.5 4 -23.4 C14.5 -22 18.8 -13.5 17.4 -3.5 C15.2 -11 10 -14.2 0 -14.2 C-9 -14.2 -15 -11 -17.4 -3.5 Z" fill={color} />;
    case "raya":
      return (
        <>
          <path d="M-17.4 -3 C-18.4 -21 -4 -26 6 -23 C15 -21 19 -13 17.4 -3 C16 -10 13 -13.8 7 -15.2 C2 -14.4 -6 -15 -12 -12.6 C-15 -11 -16.6 -7.6 -17.4 -3 Z" fill={color} />
          <path d="M6.4 -22.6 Q4.6 -18.6 6.2 -15.4" fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="0.8" />
        </>
      );
    case "calvo":
      return (
        <>
          <path d="M-17.6 1 C-18 -6 -16.4 -10.4 -13.4 -12 L-13 3 Z" fill={color} />
          <path d="M17.6 1 C18 -6 16.4 -10.4 13.4 -12 L13 3 Z" fill={color} />
          <ellipse cx="-5" cy="-15" rx="5" ry="2.4" fill="rgb(255 255 255 / 0.22)" transform="rotate(-18 -5 -15)" />
        </>
      );
    case "rulos":
      return <path d="M-17.2 -3 C-17 -14 -12 -18 -6 -18.5 C0 -19 8 -19 13 -16 C16 -14 17.6 -9 17.2 -3 C14 -10 8 -12.6 0 -12.6 C-8 -12.6 -14 -10 -17.2 -3 Z" fill={color} />;
  }
}
