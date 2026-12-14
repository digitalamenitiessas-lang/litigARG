"use client";

import { ChevronDown, Keyboard, Lightbulb, Mic, MicOff, Send, Timer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { extraerCitas, formaPregunta } from "@/lib/analisis";
import { V } from "@/lib/edicion";
import { dictadoDisponible, iniciarDictado } from "@/lib/efectos";
import { contarPalabras, duracionEstimada, mmss, muletillas } from "@/lib/oratoria";
import type { Caso } from "@/lib/types";
import { PensandoIA, SelloIA } from "../ia";
import { Boton, cx } from "../ui";

const INICIOS = {
  directo: ["¿Qué ", "¿Cómo ", "¿Cuándo ", "¿Dónde ", "Describa ", "¿Qué pasó después?"],
  contra: ["Usted ", "¿Es correcto que ", "¿Es cierto que ", ", ¿verdad?"],
};

/** Fila de atajos: en el celular, una sola línea que se desliza de costado; desde sm, se acomoda en varias. Es `relative` para que los textos `sr-only` no se escapen de la fila y ensanchen la página. */
const FILA_CHIPS = "sin-barra relative -mx-4 mb-2 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0";

/** Pista de la IA para la próxima pregunta. */
export interface Pista {
  pregunta: string;
  porque: string;
  proposicion: number | null;
}

export interface MetaEnvio {
  /** Segundos efectivamente hablados con el micrófono (null si se escribió). */
  segundosHablados: number | null;
}

export function Compositor({
  tipo,
  tipoExamen,
  caso,
  guiado,
  deshabilitado,
  restantes,
  momento,
  limiteSegundos,
  plan = [],
  usadas = [],
  oral = false,
  compacto = false,
  apunta,
  proposiciones,
  onCambio,
  onCambiarOral,
  onEnviar,
  onTerminar,
  pendientes = [],
  pista,
}: {
  tipo: "pregunta" | "alegato";
  tipoExamen?: "directo" | "contra";
  caso: Caso;
  guiado: boolean;
  deshabilitado: boolean;
  restantes?: number;
  momento?: "apertura" | "cierre";
  /** Tiempo asignado al alegato. */
  limiteSegundos?: number;
  /** Preguntas preparadas para este testigo. */
  plan?: string[];
  usadas?: string[];
  oral?: boolean;
  /** Teclado abierto en el celular: menos alto y sin rótulo. */
  compacto?: boolean;
  /** A qué proposición apunta la pregunta que se está escribiendo. */
  apunta?: string | null;
  /** En el alegato: qué proposiciones ya cubre el texto. */
  proposiciones?: { numero: number; ok: boolean }[];
  onCambio?: (texto: string) => void;
  onCambiarOral?: (v: boolean) => void;
  onEnviar: (texto: string, meta: MetaEnvio) => void;
  onTerminar?: () => void;
  /** Lo que la teoría del caso todavía espera de este testigo: se avisa antes de cerrar el examen. */
  pendientes?: { numero: number; dato: string }[];
  /** Con IA en modo guiado: pedir una pista (cuántas quedan y quién la escribe). */
  pista?: { restantes: number; pedir: () => Promise<Pista>; modelo: string | null };
}) {
  const [texto, setTexto] = useState("");
  const [dictando, setDictando] = useState(false);
  const [hablados, setHablados] = useState(0);
  const inicioDictado = useRef<number | null>(null);
  const detener = useRef<(() => void) | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [puedeDictar, setPuedeDictar] = useState(false);
  /** En el celular, la lista de lo que falta en el alegato se resume en una línea y se despliega a pedido. */
  const [verLista, setVerLista] = useState(false);
  /** Cerrar un examen con prueba pendiente pide confirmación: después no se puede volver a preguntar. */
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const [sugerencia, setSugerencia] = useState<{ cargando: boolean; datos?: Pista; error?: string } | null>(null);

  const pedirPista = async () => {
    if (!pista || sugerencia?.cargando) return;
    setSugerencia({ cargando: true });
    try {
      setSugerencia({ cargando: false, datos: await pista.pedir() });
    } catch (e) {
      // Si la sala se cerró mientras tanto, el pedido se canceló: no hay nada que mostrar.
      if ((e as Error).name === "AbortError") return;
      setSugerencia({ cargando: false, error: (e as Error).message });
    }
  };

  useEffect(() => {
    // La disponibilidad del reconocimiento de voz solo se conoce en el navegador.
    const t = setTimeout(() => setPuedeDictar(dictadoDisponible()), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!deshabilitado && !oral && window.matchMedia("(pointer: fine)").matches) area.current?.focus();
  }, [deshabilitado, tipo, oral]);

  useEffect(() => () => detener.current?.(), []);

  useEffect(() => {
    onCambio?.(texto);
  }, [texto, onCambio]);

  const vozActiva = oral && puedeDictar;

  const enviar = () => {
    const t = texto.trim();
    if (!t || deshabilitado) return;
    detener.current?.();
    onEnviar(t, { segundosHablados: hablados > 0 ? hablados : null });
    setTexto("");
    setHablados(0);
  };

  const iniciar = () => {
    if (dictando || deshabilitado) return;
    const base = texto ? texto.trimEnd() + " " : "";
    setDictando(true);
    inicioDictado.current = Date.now();
    detener.current = iniciarDictado(
      (t) => setTexto(base + t),
      () => {
        if (inicioDictado.current) setHablados((h) => h + (Date.now() - inicioDictado.current!) / 1000);
        inicioDictado.current = null;
        setDictando(false);
        detener.current = null;
      },
    );
  };
  const parar = () => detener.current?.();
  const alternarDictado = () => (dictando ? parar() : iniciar());

  const forma = tipo === "pregunta" && texto.trim().length > 6 ? formaPregunta(texto) : null;
  const avisoForma =
    forma && tipoExamen === "directo" && (forma === "sugestiva" || forma === "compuesta")
      ? `Parece ${forma}: en el directo te la pueden objetar.`
      : forma && tipoExamen === "contra" && forma === "abierta"
        ? `Pregunta abierta en ${V.contraexamen}: el testigo puede explayarse.`
        : forma === "compuesta"
          ? "Parece compuesta: una idea por pregunta."
          : null;

  const pendientesPlan = plan.filter((p) => !usadas.includes(p.trim()));
  const segundos = hablados > 0 ? Math.round(hablados) : duracionEstimada(texto);
  const exceso = limiteSegundos ? segundos > limiteSegundos : false;
  const cercano = limiteSegundos ? segundos > limiteSegundos * 0.8 : false;
  const nMuletillas = tipo === "alegato" ? muletillas(texto).length : 0;
  const estructura = tipo === "alegato" && guiado ? itemsEstructura(texto, caso) : [];

  return (
    <div className={cx("relative border-t border-linea bg-tinta-hondo px-4 pb-3 sm:px-6", compacto ? "pt-2" : "pt-3")}>
      <div className="mx-auto max-w-[46rem]">
        <div className={cx("flex items-center gap-2", !compacto || pista ? "mb-2" : "")}>
          <p className={cx("flex items-center gap-2 text-[12px] font-semibold text-celeste", compacto && "sr-only")}>
            <span className="size-1.5 animate-latido rounded-full bg-celeste" aria-hidden />
            {tipo === "alegato" ? (momento === "cierre" ? "Tu alegato final" : "Tu alegato de apertura") : tipoExamen === "directo" ? `Tu turno: ${V.examenDirecto}` : `Tu turno: ${V.contraexamen}`}
          </p>
          {tipo === "pregunta" && pista && (
            <button
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => void pedirPista()}
              disabled={pista.restantes <= 0 || sugerencia?.cargando || deshabilitado}
              title={pista.restantes > 0 ? `La IA te sugiere una pregunta y por qué. Te quedan ${pista.restantes} en esta audiencia.` : "Ya usaste las pistas de esta audiencia."}
              className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-violeta/35 bg-violeta/[0.07] px-2.5 py-1 text-[12px] font-semibold text-violeta-claro transition-colors hover:border-violeta hover:bg-violeta/12 disabled:opacity-45"
            >
              <Lightbulb size={13} aria-hidden /> Pista con IA
              <span className="font-normal text-violeta-claro/80">({pista.restantes})</span>
            </button>
          )}
        </div>
        {sugerencia && (
          <div className="mb-2 rounded-xl border border-violeta/30 bg-violeta/[0.06] px-3 py-2.5" aria-live="polite">
            {sugerencia.cargando ? (
              <PensandoIA texto="Claude lee el acta y piensa tu próxima pregunta…" />
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <SelloIA texto="Pista" modelo={pista?.modelo} />
                  <span className="text-[11px] text-niebla">Solo la ves vos</span>
                  <button type="button" onClick={() => setSugerencia(null)} aria-label="Cerrar la pista" className="ml-auto text-niebla hover:text-papel">
                    <X size={14} />
                  </button>
                </div>
                {sugerencia.datos ? (
                  <>
                    <p className="mt-1.5 text-[14.5px] font-medium">“{sugerencia.datos.pregunta}”</p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-niebla">
                      {sugerencia.datos.porque}
                      {sugerencia.datos.proposicion != null && ` Apunta a la proposición ${sugerencia.datos.proposicion}.`}
                    </p>
                    <button
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setTexto(sugerencia.datos!.pregunta);
                        setSugerencia(null);
                        area.current?.focus();
                      }}
                      className="mt-2 rounded-md bg-violeta px-2.5 py-1 text-xs font-semibold text-white hover:brightness-110"
                    >
                      Usar esta pregunta
                    </button>
                  </>
                ) : (
                  <p className="mt-1 text-[12.5px] text-sello-claro">{sugerencia.error}</p>
                )}
              </>
            )}
          </div>
        )}
        {tipo === "alegato" && (guiado || (proposiciones?.length ?? 0) > 0) && (
          <>
            {/* Celular: «Estructura 2/5 · Anunciás 1/3», y al tocarlo, la lista completa. Desde sm, la lista siempre a la vista. */}
            <button
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setVerLista((v) => !v)}
              aria-expanded={verLista}
              className="mb-2 flex w-full items-center gap-3 text-left text-xs text-niebla sm:hidden"
            >
              {guiado && <Cuenta nombre="Estructura" hechos={estructura.filter((i) => i.ok).length} total={estructura.length} />}
              {proposiciones && proposiciones.length > 0 && (
                <Cuenta nombre={momento === "cierre" ? "Argumentás" : "Anunciás"} hechos={proposiciones.filter((p) => p.ok).length} total={proposiciones.length} />
              )}
              <span className="ml-auto flex items-center gap-1 text-celeste">
                {verLista ? "Ocultar" : "Ver qué falta"}
                <ChevronDown size={13} className={cx("transition-transform", verLista && "rotate-180")} aria-hidden />
              </span>
            </button>
            <div className={cx("mb-2 flex-wrap items-center gap-1.5 gap-y-1.5 text-xs sm:flex", verLista ? "flex" : "hidden")}>
              {guiado && <Estructura items={estructura} compacto={compacto} />}
              {proposiciones && proposiciones.length > 0 && (
                <>
                  <span className={cx("ml-1.5 mr-0.5 shrink-0 text-niebla", compacto && "sm:sr-only")}>{momento === "cierre" ? "Argumentás" : "Anunciás"}</span>
                  {proposiciones.map((p) => (
                    <span
                      key={p.numero}
                      title={`Proposición ${p.numero}`}
                      className={cx("shrink-0 rounded-md px-1.5 py-0.5 font-maquina font-bold transition-colors", p.ok ? "bg-celeste-tenue text-celeste-claro" : "border border-dashed border-pendiente text-niebla")}
                    >
                      {p.ok ? "✓ " : ""}P{p.numero}
                      <span className="sr-only">{p.ok ? " (cubierta)" : " (falta)"}</span>
                    </span>
                  ))}
                </>
              )}
            </div>
          </>
        )}

        {tipo === "pregunta" && pendientesPlan.length > 0 && (
          <div className={FILA_CHIPS}>
            <span className="shrink-0 text-xs text-niebla">Tu plan:</span>
            {pendientesPlan.slice(0, 4).map((p) => (
              <button
                key={p}
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => {
                  setTexto(p);
                  area.current?.focus();
                }}
                className="max-w-[16rem] shrink-0 truncate rounded-md border border-celeste/40 bg-celeste/10 px-2.5 py-1.5 text-xs text-celeste-claro hover:border-celeste sm:max-w-full sm:shrink"
                title={p}
              >
                {p}
              </button>
            ))}
          </div>
        )}
        {tipo === "pregunta" && guiado && tipoExamen && pendientesPlan.length === 0 && !vozActiva && (
          <div className={FILA_CHIPS}>
            {INICIOS[tipoExamen].map((i) => (
              <button
                key={i}
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => {
                  setTexto((t) => (i.startsWith(",") ? t.replace(/\?*\s*$/, "") + i : i));
                  area.current?.focus();
                }}
                className="shrink-0 rounded-md border border-linea/80 px-2.5 py-1.5 text-xs text-niebla hover:border-celeste hover:text-papel"
              >
                {i.trim()}
              </button>
            ))}
          </div>
        )}

        {vozActiva ? (
          <div className="flex flex-col gap-2">
            {texto && (
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={tipo === "alegato" ? 4 : 2}
                aria-label="Transcripción editable"
                className="barra-fina w-full resize-none rounded-xl border-2 border-noche bg-pizarra px-4 py-3 text-[15px] outline-none focus:border-celeste"
              />
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  iniciar();
                }}
                onPointerUp={parar}
                onPointerLeave={() => dictando && parar()}
                onKeyDown={(e) => {
                  if (e.key === " " && !dictando) {
                    e.preventDefault();
                    iniciar();
                  }
                }}
                onKeyUp={(e) => e.key === " " && parar()}
                disabled={deshabilitado}
                aria-pressed={dictando}
                className={cx(
                  "flex flex-1 select-none items-center justify-center gap-2.5 rounded-2xl py-4 text-[15px] font-semibold transition",
                  dictando ? "bg-sello text-white shadow-[0_0_0_6px_color-mix(in_oklab,var(--color-sello)_25%,transparent)]" : "bg-celeste text-tinta-hondo hover:bg-celeste-claro",
                )}
              >
                {dictando ? <MicOff size={20} /> : <Mic size={20} />}
                {dictando ? "Te escucho… soltá para terminar" : texto ? "Mantené apretado para seguir hablando" : "Mantené apretado para hablar"}
              </button>
              <button
                type="button"
                onClick={enviar}
                disabled={deshabilitado || !texto.trim() || dictando}
                aria-label={tipo === "alegato" ? "Presentar alegato" : "Preguntar"}
                className="grid size-14 place-items-center rounded-2xl bg-pizarra-claro text-papel transition hover:bg-linea disabled:opacity-40"
              >
                <Send size={20} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <textarea
              ref={area}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && (tipo === "pregunta" || e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  enviar();
                }
              }}
              disabled={deshabilitado}
              rows={tipo === "alegato" ? (compacto ? 3 : 4) : 1}
              maxLength={tipo === "alegato" ? 4000 : 500}
              placeholder={
                tipo === "alegato"
                  ? momento === "cierre"
                    ? "Señoría: la prueba producida demostró que…"
                    : "Señoría: este es un caso sobre…"
                  : tipoExamen === "directo"
                    ? "Una pregunta abierta…"
                    : "Una pregunta cerrada y corta…"
              }
              aria-label={tipo === "alegato" ? "Tu alegato" : "Tu pregunta"}
              className={cx(
                "barra-fina min-w-0 flex-1 resize-none rounded-xl border-2 border-noche bg-pizarra px-4 py-3 text-[16px] leading-relaxed outline-none [field-sizing:content]",
                "transition-[border-color,box-shadow] placeholder:text-niebla/80 focus:border-celeste focus:shadow-[0_0_0_4px_var(--color-celeste-tenue)] disabled:opacity-50",
                tipo === "alegato" ? (compacto ? "max-h-[30vh] min-h-[5.5rem]" : "max-h-[32vh] min-h-[7.5rem]") : "max-h-40 min-h-[52px]",
              )}
            />
            <div className={cx("flex gap-2", tipo === "alegato" && "flex-col")}>
              {puedeDictar && (
                <button
                  type="button"
                  onClick={alternarDictado}
                  disabled={deshabilitado}
                  aria-pressed={dictando}
                  aria-label={dictando ? "Detener dictado" : "Dictar con el micrófono"}
                  title={dictando ? "Detener dictado" : "Dictar con el micrófono"}
                  className={cx(
                    "grid size-11 place-items-center rounded-xl border transition-colors disabled:opacity-40",
                    dictando ? "animate-pulse border-sello bg-sello/20 text-sello" : "border-linea text-niebla hover:text-papel",
                  )}
                >
                  {dictando ? <MicOff size={18} /> : <Mic size={18} />}
                </button>
              )}
              <button
                type="button"
                onClick={enviar}
                disabled={deshabilitado || !texto.trim()}
                aria-label={tipo === "alegato" ? "Presentar alegato" : "Preguntar"}
                className="grid size-11 place-items-center rounded-xl bg-noche text-white transition hover:bg-celeste active:translate-y-px disabled:opacity-40"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        )}

        {confirmarCierre && onTerminar && pendientes.length > 0 && (
          <div role="alert" className="mt-2 rounded-xl border border-sol/40 bg-sol/10 px-3.5 py-2.5 text-[13.5px] leading-snug">
            <p className="font-semibold text-papel">Todavía no surgió con este testigo:</p>
            <ul className="mt-1 space-y-0.5 text-niebla">
              {pendientes.slice(0, 3).map((p) => (
                <li key={`${p.numero}-${p.dato}`}>
                  Proposición {p.numero}: «{p.dato}»
                </li>
              ))}
              {pendientes.length > 3 && <li>Y {pendientes.length - 3} más.</li>}
            </ul>
            <p className="mt-1 text-niebla">Una vez cerrado el examen, no se le puede volver a preguntar.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Boton className="px-3 py-1.5 text-xs" onClick={() => setConfirmarCierre(false)}>
                Seguir preguntando
              </Boton>
              <Boton variante="secundario" className="px-3 py-1.5 text-xs" onClick={onTerminar} disabled={deshabilitado}>
                Cerrar el examen
              </Boton>
            </div>
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-niebla">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {tipo === "alegato" && limiteSegundos && (
              <span className={cx("flex items-center gap-1 tabular-nums", exceso ? "text-sello" : cercano ? "text-sol" : "text-niebla")}>
                <Timer size={12} />
                {mmss(segundos)} / {mmss(limiteSegundos)}
                {hablados > 0 ? " hablados" : " estimados"}
              </span>
            )}
            {nMuletillas > 0 && <span className="text-sol">{nMuletillas} {nMuletillas === 1 ? "muletilla" : "muletillas"}</span>}
            {apunta && !avisoForma && <span className="font-semibold text-celeste-claro">{apunta}</span>}
            <span className={cx(avisoForma && "text-sol")}>
              {avisoForma ??
                (tipo === "alegato" ? (
                  <>
                    {contarPalabras(texto)} palabras
                    <span className="solo-teclado"> · Ctrl/⌘ + Enter para presentar</span>
                  </>
                ) : (
                  <>
                    <span className="solo-teclado">Enter para preguntar</span>
                    {restantes !== undefined && restantes <= 2 && (
                      <span className="text-sol">
                        <span className="solo-teclado"> · </span>
                        {restantes === 1 ? "te queda una pregunta" : `te quedan ${restantes} preguntas`}
                      </span>
                    )}
                  </>
                ))}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {puedeDictar && onCambiarOral && (
              <button
                type="button"
                onClick={() => onCambiarOral(!oral)}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-niebla hover:bg-pizarra hover:text-papel"
                title={oral ? "Escribir en lugar de hablar" : "Hablar en lugar de escribir"}
              >
                {oral ? <Keyboard size={13} /> : <Mic size={13} />}
                {oral ? "Escribir" : "Modo oral"}
              </button>
            )}
            {tipo === "pregunta" && onTerminar && !confirmarCierre && (
              <Boton
                variante="secundario"
                className="px-3 py-1.5 text-xs"
                onClick={() => (pendientes.length ? setConfirmarCierre(true) : onTerminar())}
                disabled={deshabilitado}
              >
                Sin más preguntas
              </Boton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Qué partes del alegato ya aparecen en el texto (modo guiado). */
function itemsEstructura(texto: string, caso: Caso) {
  const t = texto.toLowerCase();
  const nombres = [...caso.testigos.map((x) => x.nombre.split(" ").slice(-1)[0].toLowerCase()), ...caso.prueba.map((p) => p.id.toLowerCase())];
  return [
    { id: "tema", nombre: "Tema del caso", ok: contarPalabras(texto) >= 15 },
    { id: "hechos", nombre: "Hechos", ok: /\b(\d{4}|el día|cuando|trabaj|ingres|choc|cay|empuj|golpe|despid)\w*/i.test(t) },
    { id: "prueba", nombre: "Prueba", ok: nombres.some((n) => t.includes(n)) || /\b(testig|document|pericia|informe|video|acta)\w*/i.test(t) },
    { id: "derecho", nombre: "Derecho", ok: extraerCitas(texto).length > 0 },
    { id: "pedido", nombre: "Pedido", ok: /\b(solicit|pido|pedimos|requier|condene|absuelva|haga lugar|rechace)\w*/i.test(t) },
  ];
}

/** «Estructura 2/5»: el resumen de una lista en el celular. */
function Cuenta({ nombre, hechos, total }: { nombre: string; hechos: number; total: number }) {
  return (
    <span className="shrink-0">
      {nombre}{" "}
      <span className={cx("cifra font-bold", hechos === total ? "text-ruda-tinta" : "text-papel")}>
        {hechos}/{total}
      </span>
    </span>
  );
}

/** Checklist en vivo de la estructura del alegato (modo guiado). */
function Estructura({ items, compacto }: { items: ReturnType<typeof itemsEstructura>; compacto?: boolean }) {
  return (
    <>
      <span className={cx("mr-0.5 shrink-0 text-niebla", compacto && "sm:sr-only")}>Estructura</span>
      {items.map((i) => (
        <span key={i.id} className={cx("shrink-0 rounded-md px-2 py-0.5 transition-colors", i.ok ? "bg-ruda/15 text-ruda-tinta" : "bg-pizarra-claro text-niebla")}>
          {i.ok ? "✓ " : ""}
          {i.nombre}
          {!i.ok && <span className="sr-only"> (falta)</span>}
        </span>
      ))}
    </>
  );
}
