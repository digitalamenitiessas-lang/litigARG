"use client";

import { ArrowLeft, BookMarked, HelpCircle, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BarraProgreso, Boton, Encabezado, cx } from "@/components/ui";
import { FORMAS, RELAMPAGO, itemsNorma, mezclar } from "@/lib/drills";
import { V, mayuscula, segun } from "@/lib/edicion";
import { useSonido } from "@/lib/hooks";
import { FUEROS } from "@/lib/casos";
import { motivoProcede } from "@/lib/catalogo";
import { citaCorta, fundamentoObjecion } from "@/lib/fundamentos";
import { catalogoActual } from "@/lib/catedra";
import { useStore } from "@/lib/store";

type DrillId = "relampago" | "forma" | "norma";

const DRILLS: { id: DrillId; nombre: string; descripcion: string; segundos: number; icono: typeof Zap; dimension: string }[] = [
  { id: "relampago", nombre: "Objeción relámpago", descripcion: "Una pregunta, unos segundos: ¿se objeta? ¿Por qué motivo?", segundos: 9, icono: Zap, dimension: "Objeciones" },
  { id: "forma", nombre: "Abierta o cerrada", descripcion: `Clasificá preguntas al instante: la base del directo y del ${V.contraexamen}.`, segundos: 6, icono: HelpCircle, dimension: `${mayuscula(V.examenDirecto)} y ${V.contraexamen}` },
  { id: "norma", nombre: "Norma exacta", descripcion: "Te mostramos qué dice la norma; vos elegís el artículo.", segundos: 12, icono: BookMarked, dimension: "Fundamentación jurídica" },
];

interface Ronda {
  enunciado: string;
  contexto?: string;
  opciones: { id: string; texto: string }[];
  correcta: string;
  explicacion: string;
  /** Norma que funda la objeción correcta, según la materia del ejemplo. */
  fundamento?: string;
}

function armarRondas(drill: DrillId): Ronda[] {
  const cat = catalogoActual();
  if (drill === "relampago") {
    // Solo las preguntas cuyo motivo rige en la cátedra para ese examen.
    return mezclar(RELAMPAGO.filter((it) => !it.correcta || motivoProcede(cat, it.correcta, it.contexto)))
      .slice(0, 10)
      .map((it) => ({
        enunciado: it.pregunta,
        contexto: `${mayuscula(it.contexto === "directo" ? V.examenDirecto : V.contraexamen)} · ${FUEROS[it.fuero].nombre}`,
        opciones: [{ id: "ninguna", texto: "Sin objeción" }, ...cat.motivosActivos.map((m) => ({ id: m, texto: cat.motivos[m].nombre }))],
        correcta: it.correcta ?? "ninguna",
        explicacion: it.explicacion,
        fundamento: it.correcta ? citaCorta(fundamentoObjecion(it.fuero, it.correcta, cat.normasPorId).normas) || undefined : undefined,
      }));
  }
  if (drill === "forma") {
    return mezclar(FORMAS)
      .slice(0, 10)
      .map((it) => ({
        enunciado: it.pregunta,
        opciones: [
          { id: "abierta", texto: "Abierta" },
          { id: "cerrada", texto: "Cerrada" },
          { id: "sugestiva", texto: "Sugestiva" },
        ],
        correcta: it.correcta,
        explicacion: it.explicacion,
      }));
  }
  return itemsNorma(10, cat.normas).map((it) => ({
    enunciado: it.enunciado,
    opciones: it.opciones.map((o) => ({ id: o, texto: o })),
    correcta: it.correcta,
    explicacion: it.explicacion,
  }));
}

export default function Entrenamiento() {
  return (
    <Suspense fallback={null}>
      <EntrenamientoCliente />
    </Suspense>
  );
}

function EntrenamientoCliente() {
  const params = useSearchParams();
  const router = useRouter();
  const inicial = params.get("drill") as DrillId | null;
  const [activo, setActivo] = useState<DrillId | null>(inicial && DRILLS.some((d) => d.id === inicial) ? inicial : null);
  const [partida, setPartida] = useState(0);

  if (activo) {
    return (
      <Juego
        key={`${activo}-${partida}`}
        drill={DRILLS.find((d) => d.id === activo)!}
        onOtra={() => setPartida((n) => n + 1)}
        onSalir={() => {
          setActivo(null);
          router.replace("/entrenamiento");
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-10">
      <Encabezado
        titulo="Entrenamiento"
        bajada="Rondas de dos minutos para entrenar reflejos entre audiencia y audiencia. Suman XP y ajustan tu perfil."
        accion={
          <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
            <Link href="/guia" className="tactil text-celeste hover:underline">
              Guía del litigante
            </Link>
            <Link href="/tutorial" className="tactil text-celeste hover:underline">
              Repetir el tutorial de la sala
            </Link>
            <Link href="/diagnostico" className="tactil text-celeste hover:underline">
              Volver a calibrar mi perfil
            </Link>
          </div>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-3">
        {DRILLS.map((d) => {
          const Icono = d.icono;
          return (
            <button
              key={d.id}
              onClick={() => setActivo(d.id)}
              className="group flex flex-col overflow-hidden rounded-xl border border-linea/70 bg-pizarra/55 text-left transition-[border-color,transform] hover:-translate-y-0.5 hover:border-celeste/70"
            >
              <Muestra id={d.id} />
              <div className="flex flex-1 flex-col p-5">
                <p className="flex items-center gap-2 text-lg font-semibold">
                  <Icono className="text-celeste" size={18} /> {d.nombre}
                </p>
                <p className="mt-1.5 flex-1 text-sm text-niebla">{d.descripcion}</p>
                <p className="mt-4 text-xs text-niebla">
                  10 rondas de {d.segundos} segundos. Entrena {d.dimension.toLowerCase()}.
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Una muestra de lo que se juega en cada entrenamiento. */
function Muestra({ id }: { id: DrillId }) {
  return (
    <div className="relative h-32 overflow-hidden border-b border-linea/60 bg-tinta-hondo/70 px-5 py-4" aria-hidden>
      {id === "relampago" && (
        <div className="flex h-full flex-col justify-between">
          <p className="border-l-2 border-sello pl-3 text-[13px] leading-snug text-niebla">“¿No es cierto que usted llegó tarde y además mintió?”</p>
          <div className="flex items-center gap-3">
            <span className="titular rounded-md bg-sello px-3 py-1.5 text-[14px] text-white transition-transform group-hover:scale-105">¡Objeción!</span>
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-linea">
              <span className="block h-full w-2/3 rounded-full bg-sello" />
            </span>
            <span className="cifra text-[15px] font-bold text-sello-claro">6.2 s</span>
          </div>
        </div>
      )}
      {id === "forma" && (
        <div className="flex h-full flex-col justify-between">
          <p className="border-l-2 border-celeste pl-3 text-[13px] leading-snug text-niebla">“¿Qué vio cuando entró al depósito?”</p>
          <div className="flex gap-2 text-[12px]">
            <span className="rounded-md border border-ruda bg-ruda/15 px-2.5 py-1 text-ruda-tinta">Abierta</span>
            <span className="rounded-md border border-linea px-2.5 py-1 text-niebla">Cerrada</span>
            <span className="rounded-md border border-linea px-2.5 py-1 text-niebla">Sugestiva</span>
          </div>
        </div>
      )}
      {id === "norma" && (
        <div className="flex h-full items-center gap-4">
          <div className="papel rounded-[4px] px-3 py-2 font-maquina text-[11.5px] leading-snug shadow-[0_8px_18px_-10px_rgb(20_33_61/0.28)] transition-transform group-hover:-rotate-1">
            {segun("Indemnización por antigüedad: un mes de sueldo por cada año…", "Despido sin causa justificada: treinta días de salario básico por cada año de servicio…")}
          </div>
          <span className="cifra shrink-0 text-[26px] font-bold text-manila">{segun("art. 245", "art. 58")}</span>
        </div>
      )}
    </div>
  );
}

function Juego({ drill, onSalir, onOtra }: { drill: (typeof DRILLS)[number]; onSalir: () => void; onOtra: () => void }) {
  const rondas = useMemo(() => armarRondas(drill.id), [drill.id]);
  const registrar = useStore((s) => s.registrarDrill);
  const sonar = useSonido();
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [combo, setCombo] = useState(0);
  const [mejorCombo, setMejorCombo] = useState(0);
  const [puntos, setPuntos] = useState(0);
  const [restante, setRestante] = useState(drill.segundos);
  const [fin, setFin] = useState(false);
  const registrado = useRef(false);
  const r = rondas[i];

  const responder = useCallback(
    (id: string) => {
      if (elegida !== null) return;
      setElegida(id);
      if (id === r.correcta) {
        sonar("acierto");
        const n = combo + 1;
        setAciertos((a) => a + 1);
        setCombo(n);
        setMejorCombo((m) => Math.max(m, n));
        setPuntos((p) => p + 100 + Math.round(restante * 10) + (n - 1) * 25);
      } else {
        sonar("error");
        setCombo(0);
      }
    },
    [combo, elegida, r, restante, sonar],
  );

  const responderRef = useRef(responder);
  useEffect(() => {
    responderRef.current = responder;
  });

  useEffect(() => {
    if (elegida !== null || fin) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const v = drill.segundos - (Date.now() - t0) / 1000;
      if (v <= 0) {
        clearInterval(id);
        setRestante(0);
        responderRef.current("__tiempo");
      } else setRestante(v);
    }, 50);
    return () => clearInterval(id);
  }, [i, elegida, fin, drill.segundos]);

  const siguiente = () => {
    if (i + 1 >= rondas.length) {
      setFin(true);
      return;
    }
    setI(i + 1);
    setElegida(null);
    setRestante(drill.segundos);
  };

  useEffect(() => {
    if (!fin || registrado.current) return;
    registrado.current = true;
    registrar(drill.id, aciertos / rondas.length, aciertos * 8 + mejorCombo * 4);
  }, [fin, aciertos, mejorCombo, rondas.length, drill.id, registrar]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (fin) return;
      if (elegida !== null && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        siguiente();
        return;
      }
      const n = Number(e.key);
      if (elegida === null && n >= 1 && n <= r.opciones.length) responder(r.opciones[n - 1].id);
      if (elegida === null && e.key === "0" && r.opciones.length >= 10) responder(r.opciones[9].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (fin) {
    const pct = Math.round((aciertos / rondas.length) * 100);
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-6 py-10 text-center">
        <p className="text-sm text-niebla">{drill.nombre}</p>
        <p className={cx("cifra text-[110px] font-black leading-none", pct >= 80 ? "text-ruda" : pct >= 50 ? "text-sol" : "text-sello")}>{pct}%</p>
        <p className="text-niebla">
          {aciertos} de {rondas.length} aciertos. Mejor racha ×{mejorCombo}, {puntos} puntos.
        </p>
        <p className="rounded-full bg-sol/15 px-4 py-1.5 text-sm font-semibold text-sol-tinta">+{aciertos * 8 + mejorCombo * 4} XP</p>
        <div className="flex gap-3">
          <Boton onClick={onSalir} variante="secundario">
            Elegir otro
          </Boton>
          <Boton onClick={onOtra}>Otra ronda</Boton>
        </div>
      </div>
    );
  }

  const acerto = elegida === r.correcta;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <button onClick={onSalir} className="inline-flex items-center gap-2 text-sm text-niebla hover:text-papel">
          <ArrowLeft size={16} /> {drill.nombre}
        </button>
        <div className="flex items-center gap-4 text-sm">
          {combo >= 2 && (
            <motion.span key={combo} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="cifra text-[17px] font-bold text-sol">
              ×{combo}
            </motion.span>
          )}
          <span className="cifra text-[17px] font-bold">{puntos}</span>
          <span className="tabular text-niebla">
            {i + 1}/{rondas.length}
          </span>
        </div>
      </div>
      <BarraProgreso valor={(restante / drill.segundos) * 100} color={restante < 3 ? "var(--color-sello)" : "var(--color-celeste)"} alto={4} />

      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
          {drill.id === "norma" ? (
            <div className="papel cosido rounded-[6px] py-6 pr-6 pl-10 shadow-[0_18px_40px_-18px_rgb(20_33_61/0.28)]">
              <p className="font-maquina text-[11px] text-carbon/75">¿Qué artículo dice esto?</p>
              <p className="mt-2 font-maquina text-[16px] leading-relaxed">{r.enunciado}</p>
            </div>
          ) : (
            <div className={cx("border-l-[3px] py-2 pl-5", drill.id === "relampago" ? "border-sello" : "border-celeste")}>
              {r.contexto && <p className="mb-1.5 text-xs font-semibold text-niebla">{r.contexto}</p>}
              <p className="text-[24px] leading-snug font-medium">“{r.enunciado}”</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className={cx("grid gap-2", r.opciones.length > 4 ? "grid-cols-2 sm:grid-cols-3" : r.opciones.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {r.opciones.map((o, k) => {
          const esCorrecta = o.id === r.correcta;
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
              <span className="solo-teclado mr-2 inline-grid size-5 place-items-center rounded border border-linea text-[10.5px] text-niebla">{k + 1 === 10 ? 0 : k + 1}</span>
              {o.texto}
            </button>
          );
        })}
      </div>

      {elegida !== null && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-linea/70 bg-pizarra/70 p-4">
          <p className="text-sm">
            <span className={cx("font-semibold", acerto ? "text-ruda" : "text-sello")}>{acerto ? "Correcto. " : elegida === "__tiempo" ? "Se acabó el tiempo. " : "No. "}</span>
            {r.explicacion}
            {r.fundamento && <span className="text-niebla"> Fundamento: {r.fundamento}.</span>}
          </p>
          <Boton onClick={siguiente} className="px-5">
            {i + 1 >= rondas.length ? "Ver resultado" : "Siguiente"} <span className="solo-teclado text-xs opacity-60">(Enter)</span>
          </Boton>
        </motion.div>
      )}
    </div>
  );
}
