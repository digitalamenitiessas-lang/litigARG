"use client";

import { ArrowLeft, BookOpen, Check, ChevronDown, Clock, Lock, Play, Plus, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { patronesActivos, rivalRecomendado, rivalesDesbloqueados } from "@/lib/adaptativo";
import { formaPregunta } from "@/lib/analisis";
import { FUEROS } from "@/lib/casos";
import { contextoCatedra } from "@/lib/catalogo";
import { V, mayuscula } from "@/lib/edicion";
import type { RevisionPlan } from "@/lib/ia/plan";
import { escenasDisponibles, nuevaSesion } from "@/lib/motor";
import { useCatalogo } from "@/lib/catedra";
import { construirPasos, describirPaso, etapas, notaProcesal } from "@/lib/procedimiento";
import { ruta } from "@/lib/ruta";
import { useStore } from "@/lib/store";
import { estadoTeoria } from "@/lib/teoria";
import type { Caso, Modo, Parte, Plan } from "@/lib/types";
import { Caratula } from "../caratula";
import { ConGlosario } from "../glosario";
import { BotonIA, PensandoIA, SelloIA, TarjetaIA, useEstadoIA } from "../ia";
import { Boton, Chip, Retrato, cx } from "../ui";
import { Expediente } from "./expediente";
import { Mapa } from "./mapa";

export function Preparacion({ caso, rivalSugerido, escenaSugerida }: { caso: Caso; rivalSugerido: string | null; escenaSugerida?: number | null }) {
  const router = useRouter();
  const elo = useStore((s) => s.elo);
  const vencidos = useStore((s) => s.vencidos);
  const ajustes = useStore((s) => s.ajustes);
  const setAjustes = useStore((s) => s.setAjustes);
  const guardarSesion = useStore((s) => s.guardarSesion);

  const cat = useCatalogo();
  const RIVALES = cat.rivalesActivos;
  const JUECES = cat.juecesActivos;
  const desbloqueados = rivalesDesbloqueados(vencidos, RIVALES);
  const [parte, setParte] = useState<Parte>("A");
  const [rivalId, setRivalId] = useState<string>(
    rivalSugerido && desbloqueados.includes(rivalSugerido) ? rivalSugerido : rivalRecomendado(elo, vencidos, RIVALES),
  );
  const [juezId, setJuezId] = useState(JUECES[0].id);
  const [modo, setModo] = useState<Modo>(cat.competencia ? ajustes.modo : "guiado");
  const [formato, setFormato] = useState<"completa" | "escena">(escenaSugerida != null ? "escena" : "completa");
  const [escenaIdx, setEscenaIdx] = useState<number | null>(escenaSugerida ?? null);
  const [abiertoPlan, setAbiertoPlan] = useState(false);
  const [abiertoAjustes, setAbiertoAjustes] = useState(false);
  const [leyendo, setLeyendo] = useState(false);
  const [plan, setPlan] = useState<Plan>({ teoria: "", preguntas: {}, proposiciones: {} });
  const estadoIA = useEstadoIA();
  // La revisión con IA vive solo acá: firma es el plan que se revisó, para avisar si después cambió.
  const [revision, setRevision] = useState<{ datos: RevisionPlan; firma: string; parte: Parte } | null>(null);
  const [revisando, setRevisando] = useState(false);
  const [errorRevision, setErrorRevision] = useState<string | null>(null);
  const pedidoRevision = useRef<AbortController | null>(null);
  useEffect(() => () => pedidoRevision.current?.abort(), []);

  const f = FUEROS[caso.fuero];
  const pasos = construirPasos(caso);
  const escenas = escenasDisponibles(caso, parte);
  const escenaElegida = formato === "escena" ? escenas.find((e) => e.idx === escenaIdx) ?? escenas[0] : null;
  const pasoEscena = escenaElegida ? pasos[escenaElegida.idx] : null;

  // Testigos que la persona va a interrogar (en una escena, solo el de la escena).
  const aInterrogar = caso.testigos.filter((t) => {
    if (pasoEscena) return pasoEscena.kind === "examen" && pasoEscena.examinador === parte && pasoEscena.testigoId === t.id;
    return true;
  });
  const muestraTeoria = !pasoEscena || pasoEscena.kind === "alegato";

  // El mapa de la teoría del caso, antes de la audiencia: todo pendiente, con las palabras de la persona.
  const mapa = estadoTeoria(caso, parte, [], plan);
  const editarProposicion = (id: string, texto: string) => setPlan((p) => ({ ...p, proposiciones: { ...p.proposiciones, [id]: texto.trim() } }));
  const rol = caso.partes[parte].rol;
  const rivalElegido = RIVALES.find((r) => r.id === rivalId);
  const juezElegido = JUECES.find((j) => j.id === juezId);

  /** Las proposiciones que la persona reescribió, solo las de su parte. */
  const proposicionesPropias = () => {
    const propias = new Set(mapa.map((e) => e.p.id));
    return Object.fromEntries(Object.entries(plan.proposiciones ?? {}).filter(([k, v]) => propias.has(k) && v.trim()));
  };

  // Lo que revisa la IA: la parte del plan que se ve en este formato.
  const firmaDe = (p: Plan) => JSON.stringify([parte, muestraTeoria ? p.teoria.trim() : "", aInterrogar.map((t) => [t.id, p.preguntas[t.id] ?? []])]);
  const hayPlan = (muestraTeoria && plan.teoria.trim() !== "") || aInterrogar.some((t) => (plan.preguntas[t.id] ?? []).length > 0);
  const revisionVigente = revision?.parte === parte ? revision : null;
  const desactualizada = revisionVigente !== null && revisionVigente.firma !== firmaDe(plan);

  const revisar = async () => {
    pedidoRevision.current?.abort();
    const control = new AbortController();
    pedidoRevision.current = control;
    const firma = firmaDe(plan);
    const falla = "No se pudo revisar tu estrategia. Probá de nuevo en un rato.";
    setRevisando(true);
    setErrorRevision(null);
    try {
      const res = await fetch(ruta("/api/plan"), {
        method: "POST",
        signal: control.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caso,
          parteUsuario: parte,
          rivalId,
          juezId,
          modo,
          plan: {
            teoria: muestraTeoria ? plan.teoria.trim() : "",
            preguntas: Object.fromEntries(aInterrogar.map((t) => [t.id, plan.preguntas[t.id] ?? []])),
            proposiciones: proposicionesPropias(),
          },
          testigos: aInterrogar.map((t) => t.id),
          patrones: patronesActivos(useStore.getState().patrones),
          catedra: contextoCatedra(cat, caso, rivalId, juezId),
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json) setRevision({ datos: json as RevisionPlan, firma, parte });
      else setErrorRevision(json?.error ?? falla);
    } catch {
      if (!control.signal.aborted) setErrorRevision(falla);
    } finally {
      if (pedidoRevision.current === control) {
        pedidoRevision.current = null;
        setRevisando(false);
      }
    }
  };

  /** Lo que se acepta de la revisión no la deja desactualizada (salvo que ya lo estuviera). */
  const aplicarIA = (nuevo: Plan) => {
    setRevision((r) => (r && r.firma === firmaDe(plan) ? { ...r, firma: firmaDe(nuevo) } : r));
    setPlan(nuevo);
  };

  const entrando = useRef(false);
  const comenzar = () => {
    // Un doble clic mientras se navega crearía una segunda sesión huérfana.
    if (entrando.current) return;
    entrando.current = true;
    setAjustes({ modo });
    const proposiciones = proposicionesPropias();
    const limpio: Plan = {
      teoria: plan.teoria.trim(),
      preguntas: Object.fromEntries(Object.entries(plan.preguntas).map(([k, v]) => [k, v.filter((x) => x.trim())]).filter(([, v]) => v.length)),
      ...(Object.keys(proposiciones).length ? { proposiciones } : {}),
    };
    const tienePlan = limpio.teoria || Object.keys(limpio.preguntas).length || limpio.proposiciones;
    const s = nuevaSesion(caso, parte, rivalId, juezId, modo, {
      escena: escenaElegida?.idx,
      plan: tienePlan ? limpio : undefined,
    });
    guardarSesion(s);
    router.replace(`/sala/${caso.id}?sesion=${s.id}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 lg:py-12">
      <h1 className="sr-only">Preparar la audiencia: {caso.titulo}</h1>
      <Link href="/casos" className="tactil inline-flex items-center gap-2 text-sm text-niebla hover:text-papel">
        <ArrowLeft size={16} /> Volver a los casos
      </Link>
      {/* En el celular, las elecciones van enseguida de la carátula; en pantallas grandes, a su derecha. */}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-7 [grid-template-areas:'caratula'_'elegir'_'audiencia'] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'caratula_elegir'_'audiencia_elegir']">
        <div className="flex min-w-0 flex-col gap-6 [grid-area:caratula]">
          <Caratula caso={caso} pila />
          <button
            type="button"
            onClick={() => setLeyendo(true)}
            className="group flex items-center gap-3 rounded-xl border border-celeste/35 bg-celeste/[0.07] px-4 py-3 text-left transition-colors hover:bg-celeste/[0.12]"
          >
            <BookOpen size={20} className="shrink-0 text-celeste" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Leer el expediente</span>
              <span className="block text-[12.5px] text-niebla">Hechos, prueba, lo que sabe cada testigo y las normas del caso.</span>
            </span>
          </button>
        </div>
        <div className="min-w-0 self-start [grid-area:audiencia]">
          <section>
            <h2 className="mb-3 text-[15px] font-semibold">{formato === "escena" ? "La escena" : "Cómo va a ser la audiencia"}</h2>
            {formato === "escena" && escenaElegida ? (
              <p className="border-l border-linea pl-4 text-sm text-niebla">
                <span className="font-medium text-papel">{escenaElegida.nombre}.</span> {escenaElegida.detalle} Al terminar, el tribunal te da una devolución y se actualiza tu perfil. No cambia tu puntaje de litigante.
              </p>
            ) : (
              <ol className="flex flex-col gap-2 border-l border-linea pl-4 text-sm">
                {etapas(caso).map((e) => {
                  const deEtapa = pasos.filter((p) =>
                    e.id === "prueba" ? p.kind === "examen" : e.id === "alegatos" ? p.kind === "alegato" && p.momento === "apertura" : e.id === "cierre" ? p.kind === "alegato" && p.momento === "cierre" : false,
                  );
                  return (
                    <li key={e.id}>
                      <p className="font-medium">{e.nombre}</p>
                      {deEtapa.length > 0 && (
                        <p className="text-xs text-niebla">{deEtapa.map((p) => describirPaso(caso, p).replace(/ · .*$/, "")).filter((v, i, a) => a.indexOf(v) === i).join(" · ")}</p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
            {notaProcesal(caso) && <p className="mt-3 max-w-[62ch] text-xs leading-relaxed text-niebla">{notaProcesal(caso)}</p>}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-7 [grid-area:elegir]">
          <section>
            <h2 className="mb-3 text-[15px] font-semibold">Formato</h2>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["completa", "Audiencia completa", `${caso.duracionMin} minutos, con sentencia y puntaje.`],
                  ["escena", "Escena corta", "3 a 5 minutos: practicá una sola etapa."],
                ] as const
              ).map(([id, nombre, detalle]) => (
                <button
                  key={id}
                  onClick={() => setFormato(id)}
                  aria-pressed={formato === id}
                  className={cx("relative rounded-xl border p-3 pr-9 text-left transition-colors", formato === id ? ELEGIDA : SUELTA)}
                >
                  <Marca activo={formato === id} />
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    <Clock size={13} className="text-niebla" /> {nombre}
                  </p>
                  <p className="mt-0.5 text-xs text-niebla">{detalle}</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-[15px] font-semibold">Tu parte</h2>
            <div className="grid grid-cols-2 gap-3">
              {(["A", "B"] as Parte[]).map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setParte(p);
                    setEscenaIdx(null);
                  }}
                  aria-pressed={parte === p}
                  className={cx("relative rounded-xl border p-4 pr-9 text-left transition-colors", parte === p ? ELEGIDA : SUELTA)}
                >
                  <Marca activo={parte === p} />
                  <p className="font-semibold">{f.partes[p]}</p>
                  <p className="mt-1 text-sm text-niebla">{caso.partes[p].nombre}</p>
                </button>
              ))}
            </div>
          </section>

          {formato === "escena" && (
            <section>
              <h2 className="mb-3 text-[15px] font-semibold">¿Qué querés practicar?</h2>
              <div className="flex flex-col gap-2">
                {escenas.map((e) => (
                  <button
                    key={e.idx}
                    onClick={() => setEscenaIdx(e.idx)}
                    aria-pressed={escenaElegida?.idx === e.idx}
                    className={cx("relative rounded-xl border px-4 py-3 pr-9 text-left transition-colors", escenaElegida?.idx === e.idx ? ELEGIDA : SUELTA)}
                  >
                    <Marca activo={escenaElegida?.idx === e.idx} />
                    <p className="text-sm font-semibold">{e.nombre}</p>
                    <p className="text-xs text-niebla">{e.detalle}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Contraparte, tribunal y modo ya vienen elegidos según el nivel: a la vista, en una línea; se abren para cambiarlos. */}
          <section className="rounded-2xl border border-linea/70 bg-pizarra/50">
            <button
              type="button"
              onClick={() => setAbiertoAjustes(!abiertoAjustes)}
              aria-expanded={abiertoAjustes}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="min-w-0">
                <span className="text-[15px] font-semibold">Contraparte, tribunal y modo</span>
                <span className="mt-0.5 block text-[13px] text-niebla">
                  Contra {rivalElegido?.nombre} ({rivalElegido?.apodo.toLowerCase()}), ante {juezElegido?.nombre}, modo {modo === "guiado" ? "guiado" : "competencia"}.
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-celeste-claro">
                {abiertoAjustes ? "Listo" : "Cambiar"}
                <ChevronDown size={16} className={cx("transition-transform", abiertoAjustes && "rotate-180")} />
              </span>
            </button>
            {abiertoAjustes && (
              <div className="flex flex-col gap-6 border-t border-linea/60 px-4 py-4">
              <section>
                <h3 className="mb-3 text-[14px] font-semibold">Contraparte</h3>
                <div className="flex flex-col gap-2">
                  {/* Los disponibles y el próximo a desbloquear; el resto del circuito, en una línea. */}
                  {RIVALES.filter((r) => desbloqueados.includes(r.id) || r === RIVALES.find((x) => !desbloqueados.includes(x.id))).map((r) => {
                    const libre = desbloqueados.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        disabled={!libre}
                        onClick={() => setRivalId(r.id)}
                        aria-pressed={rivalId === r.id}
                        className={cx(
                          "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed",
                          rivalId === r.id ? ELEGIDA : SUELTA,
                          !libre && "opacity-45",
                        )}
                      >
                        <Retrato nombre={r.nombre} color={r.color} tam={38} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold">
                            {r.nombre} <span className="font-normal text-niebla">· {r.apodo}</span>
                          </p>
                          <p className="truncate text-xs text-niebla">{libre ? r.estilo : `Se desbloquea al vencer a ${RIVALES[RIVALES.indexOf(r) - 1]?.nombre}.`}</p>
                        </div>
                        <span className="flex items-center gap-1 text-xs text-niebla" title="Puntaje de litigante de la contraparte">
                          {!libre && <Lock size={12} />}
                          {r.elo} pts
                        </span>
                        <Marca activo={rivalId === r.id} enLinea />
                      </button>
                    );
                  })}
                  {RIVALES.length - desbloqueados.length > 1 && (
                    <p className="px-1 text-xs text-niebla">
                      Y {RIVALES.length - desbloqueados.length - 1} {RIVALES.length - desbloqueados.length - 1 === 1 ? "rival más" : "rivales más"} en el circuito, que se desbloquean de a uno.{" "}
                      <Link href="/rivales" className="text-celeste-claro underline-offset-2 hover:underline">
                        Ver el circuito
                      </Link>
                    </p>
                  )}
                </div>
              </section>

              <section>
                <h3 className="mb-3 text-[14px] font-semibold">Tribunal</h3>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-3">
                  {JUECES.map((j) => (
                    <button
                      key={j.id}
                      onClick={() => setJuezId(j.id)}
                      aria-pressed={juezId === j.id}
                      className={cx("relative rounded-xl border p-3 pr-9 text-left transition-colors", juezId === j.id ? ELEGIDA : SUELTA)}
                    >
                      <Marca activo={juezId === j.id} />
                      <p className="text-sm font-semibold">{j.nombre}</p>
                      <p className="text-xs text-niebla">{j.perfil}</p>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-3 text-[14px] font-semibold">Modo</h3>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ["guiado", "Guiado", "Mentor en vivo, claves del caso, más tiempo para objetar."],
                      ["competencia", "Competencia", cat.competencia ? "Sin ayudas. Cinco segundos para objetar." : "Tu cátedra lo habilita más adelante."],
                    ] as const
                  ).map(([id, nombre, detalle]) => (
                    <button
                      key={id}
                      disabled={id === "competencia" && !cat.competencia}
                      onClick={() => setModo(id)}
                      aria-pressed={modo === id}
                      className={cx("relative rounded-xl border p-3 pr-9 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45", modo === id ? ELEGIDA : SUELTA)}
                    >
                      <Marca activo={modo === id} />
                      <p className="text-sm font-semibold">{nombre}</p>
                      <p className="text-xs text-niebla">{detalle}</p>
                    </button>
                  ))}
                </div>
                <label className="mt-3 flex items-center gap-2 text-sm text-niebla">
                  <input type="checkbox" checked={ajustes.forzarDemo} onChange={(e) => setAjustes({ forzarDemo: e.target.checked })} className="accent-[var(--color-celeste)]" />
                  Usar el motor de demostración sin IA (no consume la API)
                </label>
              </section>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="mt-10 rounded-2xl border border-linea bg-tinta-hondo px-4 py-5 sm:px-6 sm:py-6">
        <Mapa
          caso={caso}
          estados={mapa}
          editar={editarProposicion}
          intro={
            <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-niebla">
              Estas son las proposiciones que tenés que probar como {rol.charAt(0).toLowerCase() + rol.slice(1)}, con la prueba que las sostiene y la norma que las hace
              importar. Podés reescribirlas con tus palabras. En la sala se encienden cuando un testigo las acredita y se debilitan cuando la contraparte las ataca.
            </p>
          }
        />
      </div>

      {/* La estrategia va después de las proposiciones: primero qué hay que probar, después cómo. */}
      <div className="mt-6">
        {(muestraTeoria || aInterrogar.length > 0) && (
          <section className="rounded-2xl border border-linea/70 bg-pizarra/50">
            <button
              onClick={() => setAbiertoPlan(!abiertoPlan)}
              aria-expanded={abiertoPlan}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span>
                <span className="text-[15px] font-semibold">Preparar mi estrategia</span>
                <span className="ml-2 text-xs text-niebla">opcional, recomendado</span>
                <span className="mt-0.5 block text-xs text-niebla">Lo que prepares aparece en la sala a un toque, y el evaluador mide si lo seguiste.</span>
              </span>
              <ChevronDown size={18} className={cx("shrink-0 text-niebla transition-transform", abiertoPlan && "rotate-180")} />
            </button>
            {abiertoPlan && (
              <div className="flex flex-col gap-5 border-t border-linea/60 px-4 py-4">
                {muestraTeoria && (
                  <div>
                    <label htmlFor="teoria" className="text-sm font-semibold">
                      Tu <ConGlosario texto="teoría del caso" /> en una frase
                    </label>
                    <textarea
                      id="teoria"
                      value={plan.teoria}
                      onChange={(e) => setPlan({ ...plan, teoria: e.target.value })}
                      rows={2}
                      maxLength={400}
                      placeholder={modo === "guiado" ? caso.partes[parte].teoria : "Qué pasó, qué lo prueba y por qué el derecho te da la razón."}
                      className="mt-2 w-full resize-none rounded-xl border border-linea bg-pizarra px-3 py-2 text-sm outline-none placeholder:text-niebla/60 focus:border-celeste"
                    />
                  </div>
                )}
                {aInterrogar.map((t) => (
                  <EditorPreguntas
                    key={t.id}
                    titulo={`${mayuscula(t.ofrecidoPor === parte ? V.examenDirecto : V.contraexamen)} de ${t.nombre}`}
                    tipo={t.ofrecidoPor === parte ? "directo" : "contra"}
                    preguntas={plan.preguntas[t.id] ?? []}
                    onCambiar={(ps) => setPlan({ ...plan, preguntas: { ...plan.preguntas, [t.id]: ps } })}
                    ia={
                      revisionVigente
                        ? {
                            notas: revisionVigente.datos.notas.filter((n) => n.testigo === t.id),
                            faltantes: revisionVigente.datos.faltantes.filter((x) => x.testigo === t.id),
                            aplicar: (ps) => aplicarIA({ ...plan, preguntas: { ...plan.preguntas, [t.id]: ps } }),
                          }
                        : undefined
                    }
                  />
                ))}
                {estadoIA?.ia && (
                  <div className="flex flex-col gap-3 border-t border-linea/60 pt-4">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <BotonIA type="button" onClick={revisar} disabled={!hayPlan || revisando || ajustes.forzarDemo}>
                        <Sparkles size={16} aria-hidden /> {revisionVigente ? "Volver a revisar con IA" : "Revisar mi estrategia con IA"}
                      </BotonIA>
                      {revisando ? (
                        <PensandoIA texto="Claude está leyendo tu estrategia…" />
                      ) : ajustes.forzarDemo ? (
                        <span className="text-xs text-niebla">Elegiste el motor de demostración sin IA.</span>
                      ) : !hayPlan ? (
                        <span className="text-xs text-niebla">Escribí tu teoría o alguna pregunta y la IA te dice cómo mejorarlas.</span>
                      ) : (
                        !revisionVigente && <span className="text-xs text-niebla">Te marca las preguntas objetables y lo que te falta preguntar.</span>
                      )}
                    </div>
                    {errorRevision && (
                      <p role="alert" className="text-xs text-sello-claro">
                        {errorRevision}
                      </p>
                    )}
                    {revisionVigente && (
                      <TarjetaRevision
                        datos={revisionVigente.datos}
                        modelo={estadoIA.modelo}
                        desactualizada={desactualizada}
                        teoriaActual={plan.teoria.trim()}
                        usarTeoria={(teoria) => aplicarIA({ ...plan, teoria })}
                        cerrar={() => setRevision(null)}
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      <div className="sticky bottom-0 z-10 -mx-5 mt-6 flex flex-wrap items-center justify-end gap-x-5 gap-y-2 border-t border-linea bg-tinta/90 px-5 py-3 backdrop-blur">
        <p className="mr-auto text-[13px] text-niebla">
          {rol} · {mapa.length} proposiciones para probar
        </p>
        <Boton onClick={comenzar} className="py-3 text-base">
          <Play size={18} /> {formato === "escena" ? "Empezar la escena" : "Entrar a la sala"}
        </Boton>
      </div>

      {leyendo && <CajonExpediente caso={caso} parte={parte} modo={modo} alCerrar={() => setLeyendo(false)} />}
    </div>
  );
}

const ELEGIDA = "border-celeste bg-celeste/10 ring-1 ring-celeste";
const SUELTA = "border-linea bg-pizarra/60 hover:border-niebla";

/** La tilde de la opción elegida: el color solo no alcanza para distinguirla. */
function Marca({ activo, enLinea = false }: { activo: boolean; enLinea?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid size-5 shrink-0 place-items-center rounded-full",
        !enLinea && "absolute top-3 right-3",
        activo ? "bg-celeste text-white" : "border border-linea bg-tinta-hondo/60",
      )}
    >
      {activo && <Check size={12} strokeWidth={3} />}
    </span>
  );
}

/** El expediente completo antes de entrar: se arma la teoría del caso leyendo, no a ciegas. */
function CajonExpediente({ caso, parte, modo, alCerrar }: { caso: Caso; parte: Parte; modo: Modo; alCerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [alCerrar]);
  return (
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Cerrar el expediente" onClick={alCerrar} className="absolute inset-0 cursor-default bg-noche/35" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Expediente"
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-full max-w-[480px] flex-col border-l border-linea bg-tinta-hondo shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between border-b border-linea px-4 py-3">
          <div className="min-w-0">
            <p className="text-[15px] font-bold">Expediente</p>
            <p className="truncate text-[12px] text-niebla">{caso.titulo}</p>
          </div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="tactil rounded-md p-1.5 text-niebla hover:text-papel">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1">
          <Expediente caso={caso} parte={parte} modo={modo} />
        </div>
      </div>
    </div>
  );
}

/** Preguntas por testigo en el plan (el servidor revisa con el mismo tope). */
const MAX_PREGUNTAS = 8;

const VEREDICTO_TEORIA = {
  solida: { texto: "Sólida", tono: "ruda" },
  mejorable: { texto: "Mejorable", tono: "sol" },
  debil: { texto: "Débil", tono: "sello" },
} as const;

/** "a, b y c". */
const enumerar = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);
const conPunto = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/** Botón chico para aceptar algo que propone la IA. */
function BotonChicoIA({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex shrink-0 items-center gap-1 rounded-md border border-violeta/40 bg-pizarra px-2 py-0.5 text-xs font-semibold text-violeta-claro transition-colors hover:bg-violeta/10 disabled:cursor-not-allowed disabled:opacity-45",
        className,
      )}
    />
  );
}

/** La teoría, el resumen de las notas y el consejo final. Las notas de cada pregunta van en EditorPreguntas. */
function TarjetaRevision({
  datos,
  modelo,
  desactualizada,
  teoriaActual,
  usarTeoria,
  cerrar,
}: {
  datos: RevisionPlan;
  modelo: string | null;
  desactualizada: boolean;
  teoriaActual: string;
  usarTeoria: (teoria: string) => void;
  cerrar: () => void;
}) {
  const cuenta = (v: RevisionPlan["notas"][number]["veredicto"]) => datos.notas.filter((n) => n.veredicto === v).length;
  const [objetables, mejorables, bien] = [cuenta("objetable"), cuenta("mejorable"), cuenta("bien")];
  const resumen = [
    objetables > 0 && `${objetables} ${objetables === 1 ? "objetable" : "objetables"}`,
    mejorables > 0 && `${mejorables} para mejorar`,
    bien > 0 && `${bien} ${bien === 1 ? "bien planteada" : "bien planteadas"}`,
  ].filter((x): x is string => Boolean(x));
  const sugeridas = datos.faltantes.length;
  const teoria = datos.teoria;
  return (
    <TarjetaIA
      titulo="Revisión de tu estrategia"
      modelo={modelo}
      accion={
        <button type="button" onClick={cerrar} aria-label="Cerrar la revisión" className="tactil rounded-md p-1 text-niebla hover:text-papel">
          <X size={15} />
        </button>
      }
    >
      {desactualizada && <p className="mb-3 text-xs font-medium text-sol-tinta">Cambiaste el plan: volvé a revisarlo para que la IA lo tenga en cuenta.</p>}
      <div className="flex flex-col gap-3 text-[13.5px] leading-relaxed">
        {teoria && (
          <div>
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">Tu teoría del caso</span>
              <Chip tono={VEREDICTO_TEORIA[teoria.veredicto].tono}>{VEREDICTO_TEORIA[teoria.veredicto].texto}</Chip>
            </p>
            <p className="mt-1">{teoria.comentario}</p>
            {teoria.mejorada && (
              <div className="mt-2 rounded-lg border border-violeta/20 bg-pizarra/70 px-3 py-2">
                <p className="text-xs text-niebla">Una versión mejorada</p>
                <p className="mt-0.5">“{teoria.mejorada}”</p>
                {teoriaActual === teoria.mejorada ? (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-ruda-tinta">
                    <Check size={13} aria-hidden /> Es tu teoría ahora.
                  </p>
                ) : (
                  <BotonChicoIA className="mt-2" onClick={() => teoria.mejorada && usarTeoria(teoria.mejorada)}>
                    Usar esta versión
                  </BotonChicoIA>
                )}
              </div>
            )}
          </div>
        )}
        {(resumen.length > 0 || sugeridas > 0) && (
          <p>
            {resumen.length > 0 && (
              <>
                <span className="font-semibold">Tus preguntas:</span> {enumerar(resumen)}. Las notas están debajo de cada una.{" "}
              </>
            )}
            {sugeridas > 0 && `Te sugiero ${sugeridas === 1 ? "una pregunta más" : `${sugeridas} preguntas más`}, debajo de cada testigo.`}
          </p>
        )}
        {datos.consejo && (
          <p className="border-t border-violeta/20 pt-3">
            <span className="font-semibold">Consejo:</span> {datos.consejo}
          </p>
        )}
      </div>
    </TarjetaIA>
  );
}

/** Nota de la IA debajo de una pregunta que conviene cambiar. */
function NotaIA({ nota, reemplazar }: { nota: RevisionPlan["notas"][number]; reemplazar: () => void }) {
  const objetable = nota.veredicto === "objetable";
  return (
    <div className="mt-1.5 ml-4 rounded-md border-l-2 border-violeta/50 bg-violeta/[0.06] px-2.5 py-1.5 text-[12.5px] leading-relaxed">
      <p>
        <Sparkles size={11} className="mr-1 inline align-[-1px] text-violeta" aria-hidden />
        <span className="sr-only">Nota de la IA: </span>
        <span className={cx("font-semibold", objetable ? "text-sello-claro" : "text-sol-tinta")}>{objetable ? "Objetable." : "Mejorable."}</span>
        {nota.problema && ` ${conPunto(nota.problema)}`}
        {nota.riesgo && <span className="text-niebla"> {nota.riesgo}</span>}
      </p>
      {nota.mejorada && (
        <div className="mt-1 flex flex-wrap items-start gap-x-3 gap-y-1">
          <p className="min-w-0 flex-1">
            <span className="text-niebla">Mejor:</span> “{nota.mejorada}”
          </p>
          <BotonChicoIA onClick={reemplazar}>Reemplazar</BotonChicoIA>
        </div>
      )}
    </div>
  );
}

function EditorPreguntas({
  titulo,
  tipo,
  preguntas,
  onCambiar,
  ia,
}: {
  titulo: string;
  tipo: "directo" | "contra";
  preguntas: string[];
  onCambiar: (ps: string[]) => void;
  /** La revisión con IA para este testigo: notas por pregunta (por su texto) y preguntas sugeridas. */
  ia?: { notas: RevisionPlan["notas"]; faltantes: RevisionPlan["faltantes"]; aplicar: (ps: string[]) => void };
}) {
  const [nueva, setNueva] = useState("");
  const lleno = preguntas.length >= MAX_PREGUNTAS;
  const agregar = () => {
    const t = nueva.trim();
    if (!t || lleno) return;
    onCambiar([...preguntas, t]);
    setNueva("");
  };
  const forma = nueva.trim().length > 6 ? formaPregunta(nueva) : null;
  const aviso =
    forma && tipo === "directo" && (forma === "sugestiva" || forma === "compuesta")
      ? `Parece ${forma}: en el ${V.examenDirecto} te la pueden objetar.`
      : forma && tipo === "contra" && forma === "abierta"
        ? `Abierta: en ${V.contraexamen} conviene cerrada.`
        : null;
  // Las sugeridas que ya agregó dejan de ofrecerse.
  const sugeridas = ia?.faltantes.filter((x) => !preguntas.includes(x.pregunta)) ?? [];
  return (
    <div>
      <p className="text-sm font-semibold">{titulo}</p>
      {preguntas.length > 0 && (
        <ol className="mt-2 flex flex-col gap-1.5">
          {preguntas.map((p, i) => {
            const nota = ia?.notas.find((n) => n.original === p);
            const mejorada = nota?.mejorada;
            return (
              <li key={i} className="rounded-lg bg-tinta-hondo/50 px-3 py-1.5 text-sm">
                <div className="flex items-start gap-2">
                  <span className="text-xs text-niebla">{i + 1}.</span>
                  <span className="flex-1">{p}</span>
                  {nota?.veredicto === "bien" && (
                    <span title="Bien planteada, según la IA" className="text-violeta">
                      <Check size={14} aria-hidden />
                      <span className="sr-only">Bien planteada, según la IA</span>
                    </span>
                  )}
                  <button onClick={() => onCambiar(preguntas.filter((_, j) => j !== i))} aria-label="Quitar pregunta" className="text-niebla hover:text-papel">
                    <X size={14} />
                  </button>
                </div>
                {ia && nota && nota.veredicto !== "bien" && (
                  <NotaIA nota={nota} reemplazar={() => mejorada && ia.aplicar(preguntas.map((x, j) => (j === i ? mejorada : x)))} />
                )}
              </li>
            );
          })}
        </ol>
      )}
      {ia && sugeridas.length > 0 && (
        <div className="mt-2 rounded-lg border border-violeta/25 bg-violeta/[0.04] px-3 py-2">
          <p className="flex items-center gap-2 text-xs font-semibold text-violeta-claro">
            <SelloIA /> Te faltaría preguntar
          </p>
          <ul className="mt-1.5 flex flex-col gap-2">
            {sugeridas.map((x) => (
              <li key={x.pregunta} className="flex items-start gap-3 text-[13px] leading-relaxed">
                <div className="min-w-0 flex-1">
                  <p>“{x.pregunta}”</p>
                  <p className="text-xs text-niebla">{x.porque}</p>
                </div>
                <BotonChicoIA disabled={lleno} onClick={() => !lleno && ia.aplicar([...preguntas, x.pregunta])}>
                  <Plus size={12} aria-hidden /> Agregar
                </BotonChicoIA>
              </li>
            ))}
          </ul>
          {lleno && <p className="mt-1.5 text-xs text-niebla">Ya tenés {MAX_PREGUNTAS} preguntas: quitá una para agregar otra.</p>}
        </div>
      )}
      <div className="mt-2 flex gap-2">
        <input
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              agregar();
            }
          }}
          maxLength={300}
          placeholder={tipo === "directo" ? "¿Qué vio usted…?" : "Usted estaba a diez metros, ¿correcto?"}
          aria-label={`Nueva pregunta para ${titulo}`}
          className="min-w-0 flex-1 rounded-lg border border-linea bg-pizarra px-3 py-2 text-sm outline-none placeholder:text-niebla/60 focus:border-celeste"
        />
        <button onClick={agregar} disabled={!nueva.trim() || lleno} aria-label="Agregar pregunta" className="grid size-9 place-items-center rounded-lg border border-linea text-niebla hover:text-papel disabled:opacity-40">
          <Plus size={16} />
        </button>
      </div>
      {aviso && <p className="mt-1 text-xs text-sol">{aviso}</p>}
    </div>
  );
}
