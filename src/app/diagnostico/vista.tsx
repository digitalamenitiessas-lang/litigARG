"use client";

import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BarraProgreso, Boton, Panel, cx } from "@/components/ui";
import { FORMAS, RELAMPAGO, itemsNorma, mezclar } from "@/lib/drills";
import { V, mayuscula } from "@/lib/edicion";
import { useSonido } from "@/lib/hooks";
import { MOTIVOS, MOTIVOS_LISTA } from "@/lib/procedimiento";
import { useStore } from "@/lib/store";

type Area = "objeciones" | "forma" | "norma";

interface Item {
  area: Area;
  contexto?: string;
  enunciado: string;
  opciones: { id: string; texto: string }[];
  correcta: string;
  explicacion: string;
}

const NOMBRE_AREA: Record<Area, string> = {
  objeciones: "Objeciones",
  forma: "Preguntas abiertas y cerradas",
  norma: "Normas",
};

function armar(): Item[] {
  const objeciones = mezclar(RELAMPAGO)
    .slice(0, 4)
    .map<Item>((it) => ({
      area: "objeciones",
      contexto: mayuscula(it.contexto === "directo" ? V.examenDirecto : V.contraexamen),
      enunciado: it.pregunta,
      opciones: [{ id: "ninguna", texto: "Sin objeción" }, ...MOTIVOS_LISTA.map((m) => ({ id: m, texto: MOTIVOS[m].nombre }))],
      correcta: it.correcta ?? "ninguna",
      explicacion: it.explicacion,
    }));
  const formas = mezclar(FORMAS)
    .slice(0, 2)
    .map<Item>((it) => ({
      area: "forma",
      enunciado: it.pregunta,
      opciones: [
        { id: "abierta", texto: "Abierta" },
        { id: "cerrada", texto: "Cerrada" },
        { id: "sugestiva", texto: "Sugestiva" },
      ],
      correcta: it.correcta,
      explicacion: it.explicacion,
    }));
  const normas = itemsNorma(2).map<Item>((it) => ({
    area: "norma",
    enunciado: it.enunciado,
    opciones: it.opciones.map((o) => ({ id: o, texto: o })),
    correcta: it.correcta,
    explicacion: it.explicacion,
  }));
  return [...objeciones.slice(0, 2), ...formas.slice(0, 1), ...normas.slice(0, 1), ...objeciones.slice(2), ...formas.slice(1), ...normas.slice(1)];
}

/** Diagnóstico de dos minutos: calibra el perfil y el primer rival con ocho preguntas. */
export default function Diagnostico() {
  const router = useRouter();
  const aplicar = useStore((s) => s.aplicarDiagnostico);
  const sonar = useSonido();
  const items = useMemo(() => armar(), []);
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState<Record<Area, { ok: number; n: number }>>({
    objeciones: { ok: 0, n: 0 },
    forma: { ok: 0, n: 0 },
    norma: { ok: 0, n: 0 },
  });
  const [fin, setFin] = useState(false);
  const it = items[i];

  const responder = (id: string) => {
    if (elegida) return;
    setElegida(id);
    const ok = id === it.correcta;
    sonar(ok ? "acierto" : "error");
    setAciertos((a) => ({ ...a, [it.area]: { ok: a[it.area].ok + (ok ? 1 : 0), n: a[it.area].n + 1 } }));
  };

  const siguiente = () => {
    if (i + 1 >= items.length) {
      const pct = (a: Area) => (aciertos[a].n ? aciertos[a].ok / aciertos[a].n : 0.5);
      aplicar({ objeciones: pct("objeciones"), forma: pct("forma"), norma: pct("norma") });
      setFin(true);
      return;
    }
    setI(i + 1);
    setElegida(null);
  };

  if (fin) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-5 py-10">
        <h1 className="titular text-[34px]">Listo: tu perfil quedó calibrado</h1>
        <p className="text-niebla">Con esto ajustamos tus habilidades de partida, tus misiones y el rival con el que vas a empezar.</p>
        <Panel>
          <ul className="flex flex-col gap-4">
            {(Object.keys(NOMBRE_AREA) as Area[]).map((a) => {
              const v = aciertos[a].n ? aciertos[a].ok / aciertos[a].n : 0;
              return (
                <li key={a}>
                  <div className="flex justify-between text-sm">
                    <span>{NOMBRE_AREA[a]}</span>
                    <span className="text-niebla">
                      {aciertos[a].ok} de {aciertos[a].n}
                    </span>
                  </div>
                  <BarraProgreso valor={v * 100} className="mt-1.5" color={v >= 0.75 ? "var(--color-ruda)" : v >= 0.5 ? "var(--color-celeste)" : "var(--color-sol)"} />
                </li>
              );
            })}
          </ul>
        </Panel>
        <Boton onClick={() => router.replace("/")} className="py-3">
          Ir al despacho
        </Boton>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-5 py-8">
      <div className="flex items-center justify-between">
        <Link href="/" className="tactil inline-flex items-center gap-2 text-sm text-niebla hover:text-papel">
          <ArrowLeft size={16} /> Diagnóstico
        </Link>
        <span className="text-sm text-niebla">
          {i + 1} de {items.length}
        </span>
      </div>
      <BarraProgreso valor={(i / items.length) * 100} alto={4} />
      <p className="text-sm text-niebla">Sin tiempo y sin puntaje: respondé lo que harías en una audiencia. Si no sabés, elegí lo que te parezca.</p>

      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
          {it.area === "norma" ? (
            <div className="papel cosido rounded-[6px] py-6 pr-6 pl-10 shadow-[0_18px_40px_-18px_rgb(20_33_61/0.28)]">
              <p className="font-maquina text-[11px] text-carbon/75">{NOMBRE_AREA[it.area]}: ¿qué artículo dice esto?</p>
              <p className="mt-2 font-maquina text-[16px] leading-relaxed">{it.enunciado}</p>
            </div>
          ) : (
            <div className={cx("border-l-[3px] py-2 pl-5", it.area === "objeciones" ? "border-sello" : "border-celeste")}>
              <p className="mb-1.5 text-xs font-semibold text-niebla">
                {NOMBRE_AREA[it.area]}
                {it.contexto ? `. ${it.contexto}` : ""}
              </p>
              <p className="text-[22px] leading-snug font-medium">“{it.enunciado}”</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className={cx("grid gap-2", it.opciones.length > 4 ? "grid-cols-2 sm:grid-cols-3" : it.opciones.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {it.opciones.map((o) => {
          const esCorrecta = o.id === it.correcta;
          const marcada = elegida === o.id;
          return (
            <button
              key={o.id}
              onClick={() => responder(o.id)}
              disabled={elegida !== null}
              className={cx(
                "rounded-xl border px-3 py-3 text-left text-sm transition-colors",
                elegida === null && "border-linea bg-pizarra/55 hover:border-celeste hover:bg-pizarra",
                elegida !== null && esCorrecta && "border-ruda bg-ruda/15",
                elegida !== null && marcada && !esCorrecta && "border-sello bg-sello/15",
                elegida !== null && !esCorrecta && !marcada && "border-linea/50 opacity-50",
              )}
            >
              {o.texto}
            </button>
          );
        })}
      </div>

      {elegida && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-linea/70 bg-pizarra/70 p-4">
          <p className="text-sm">
            <span className={cx("font-semibold", elegida === it.correcta ? "text-ruda" : "text-sello")}>{elegida === it.correcta ? "Correcto. " : "No. "}</span>
            {it.explicacion}
          </p>
          <Boton onClick={siguiente} className="px-5">
            {i + 1 >= items.length ? "Ver mi perfil" : "Siguiente"}
          </Boton>
        </motion.div>
      )}
    </div>
  );
}
