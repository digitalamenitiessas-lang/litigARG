"use client";

/* ---------------- Sonido sintetizado (sin archivos) ---------------- */

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function golpe(frecuencia: number, duracion: number, volumen: number, retraso = 0, tipo: OscillatorType = "sine") {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + retraso;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, frecuencia * 0.45), t + duracion);
  gain.gain.setValueAtTime(volumen, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + duracion + 0.02);
}

export const sonidos = {
  martillo: () => {
    golpe(180, 0.18, 0.5, 0, "triangle");
    golpe(150, 0.22, 0.35, 0.16, "triangle");
  },
  sello: () => golpe(95, 0.3, 0.7, 0, "square"),
  acierto: () => {
    golpe(660, 0.12, 0.18);
    golpe(990, 0.18, 0.15, 0.08);
  },
  error: () => golpe(160, 0.25, 0.2, 0, "sawtooth"),
  nivel: () => [523, 659, 784, 1046].forEach((f, i) => golpe(f, 0.3, 0.14, i * 0.09)),
  tic: () => golpe(1200, 0.03, 0.05),
};

export type Sonido = keyof typeof sonidos;

/* ---------------- Voz: lectura en voz alta y dictado ---------------- */

const VOCES: Record<string, { pitch: number; rate: number }> = {
  juez: { pitch: 0.85, rate: 0.95 },
  rival: { pitch: 1.05, rate: 1.05 },
  testigo: { pitch: 1.15, rate: 1.0 },
};

let vozEs: SpeechSynthesisVoice | null | undefined;
function elegirVoz(): SpeechSynthesisVoice | null {
  if (vozEs !== undefined) return vozEs;
  const voces = window.speechSynthesis?.getVoices() ?? [];
  vozEs = voces.find((v) => v.lang === "es-AR") ?? voces.find((v) => v.lang.startsWith("es-")) ?? null;
  return vozEs;
}

type RolVoz = "juez" | "rival" | "testigo";
const oyentes = new Set<(rol: RolVoz, hablando: boolean) => void>();

/** Avisa cuándo empieza y termina de hablar cada personaje (la escena mueve la boca del testigo con esto). */
export function alHablar(cb: (rol: RolVoz, hablando: boolean) => void): () => void {
  oyentes.add(cb);
  return () => oyentes.delete(cb);
}
const avisar = (rol: RolVoz, hablando: boolean) => oyentes.forEach((cb) => cb(rol, hablando));

export function hablar(texto: string, rol: RolVoz) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(texto);
  u.onstart = () => avisar(rol, true);
  u.onend = () => avisar(rol, false);
  u.onerror = () => avisar(rol, false);
  const v = elegirVoz();
  if (v) u.voice = v;
  u.lang = v?.lang ?? "es-AR";
  u.pitch = VOCES[rol].pitch;
  u.rate = VOCES[rol].rate;
  window.speechSynthesis.speak(u);
}

export function callar() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  (["juez", "rival", "testigo"] as const).forEach((r) => avisar(r, false));
}

interface ReconocimientoVoz {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function dictadoDisponible(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function iniciarDictado(onTexto: (texto: string, final: boolean) => void, onFin: () => void): () => void {
  const w = window as unknown as Record<string, new () => ReconocimientoVoz>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    onFin();
    return () => {};
  }
  const r = new Ctor();
  r.lang = "es-AR";
  r.continuous = true;
  r.interimResults = true;
  let acumulado = "";
  r.onresult = (e) => {
    let parcial = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) acumulado += res[0].transcript + " ";
      else parcial += res[0].transcript;
    }
    onTexto((acumulado + parcial).trim(), !parcial);
  };
  r.onend = onFin;
  r.onerror = onFin;
  r.start();
  return () => r.stop();
}
