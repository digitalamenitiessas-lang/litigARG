"use client";

import { ArrowRight, Check, Clock, Eye, Flame, GraduationCap, Play, RotateCcw, Target, Zap } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Caratula } from "@/components/caratula";
import { SelloIA, useEstadoIA } from "@/components/ia";
import { BarraProgreso, Boton, BotonLink, Chip, Panel, Retrato, Solapa, cx } from "@/components/ui";
import { casoRecomendado, dimensionMasDebil, patronesActivos, rivalRecomendado } from "@/lib/adaptativo";
import { FUEROS } from "@/lib/casos";
import { casoDe, rivalDe } from "@/lib/catalogo";
import { useCatalogo } from "@/lib/catedra";
import { DRILL_DE } from "@/lib/drills";
import { DIMENSIONES, PATRONES, nivelDe, rachaVigente, rangoDe } from "@/lib/gamificacion";
import { escenasDisponibles, nuevaSesion, pasosDeSesion } from "@/lib/motor";
import { describirPaso } from "@/lib/procedimiento";
import { useStore } from "@/lib/store";

/** Puntaje de litigante con su rótulo: un número suelto junto a un nombre no se entiende. */
function Puntaje({ valor }: { valor: number }) {
  return (
    <p className="flex flex-col items-end leading-none" title="Puntaje de litigante: sube al ganar, y más si la contraparte es más fuerte.">
      <span className="cifra text-[28px] font-bold text-papel">{valor}</span>
      <span className="mt-1 text-[11px] text-niebla">puntaje</span>
    </p>
  );
}

function saludo() {
  const h = new Date().getHours();
  return h < 6 ? "Buenas noches" : h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

const FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short" });

export default function Despacho() {
  const perfil = useStore((s) => s.perfil)!;
  const xp = useStore((s) => s.xp);
  const elo = useStore((s) => s.elo);
  const racha = rachaVigente(useStore((s) => s.racha));
  const habilidades = useStore((s) => s.habilidades);
  const historial = useStore((s) => s.historial);
  const vencidos = useStore((s) => s.vencidos);
  const casosIA = useStore((s) => s.casosIA);
  const patrones = useStore((s) => s.patrones);
  const misiones = useStore((s) => s.misiones);
  const sesiones = useStore((s) => s.sesiones);
  const estadoIA = useEstadoIA();
  const logros = useStore((s) => s.logros);
  const tutorial = useStore((s) => s.tutorial);
  const diagnosticoHecho = useStore((s) => s.diagnosticoHecho);
  const ajustes = useStore((s) => s.ajustes);
  const guardarSesion = useStore((s) => s.guardarSesion);
  const router = useRouter();
  const cat = useCatalogo();

  const n = nivelDe(xp);
  const enCurso = Object.values(sesiones)
    .filter((s) => !s.finalizada)
    .sort((a, b) => b.iniciada - a.iniciada)[0];
  const casoEnCurso = enCurso ? casoDe(cat, enCurso.casoId, casosIA) : undefined;
  // El caso en curso se retoma desde su tarjeta: recomendarlo de nuevo abriría una segunda audiencia del mismo caso.
  const sinEnCurso = <T extends { id: string }>(cs: T[]) => (enCurso ? cs.filter((c) => c.id !== enCurso.casoId) : cs);
  const rec = casoRecomendado(habilidades, historial, perfil.fueros, sinEnCurso(casosIA), sinEnCurso(cat.casos));
  const rival = rivalDe(cat, rivalRecomendado(elo, vencidos, cat.rivalesActivos));
  const juez = cat.juecesActivos[0];
  const activos = patronesActivos(patrones);
  const debil = dimensionMasDebil(habilidades);
  // Escena corta sugerida: la que ejercita la dimensión más débil.
  const escenaSugerida =
    escenasDisponibles(rec.caso, "A").find((e) => e.dimensiones.includes(debil)) ?? escenasDisponibles(rec.caso, "A")[0];
  const pendientes = misiones?.items.filter((m) => !m.completada).length ?? 0;
  const drill = DRILL_DE[debil];
  // El tutorial se ofrece a quien todavía no litigó: después pasa a ser un enlace en Entrenamiento.
  const ofrecerTutorial = !tutorial?.hecho && historial.length === 0;

  const empezar = (escena?: number) => {
    const s = nuevaSesion(rec.caso, "A", rival.id, juez.id, cat.competencia ? ajustes.modo : "guiado", { escena });
    guardarSesion(s);
    router.push(`/sala/${rec.caso.id}?sesion=${s.id}`);
  };

  const bajada =
    historial.length === 0
      ? `Tu primera audiencia está lista: un caso corto contra ${rival.nombre}, ${rival.apodo.charAt(0).toLowerCase()}${rival.apodo.slice(1)}.`
      : pendientes
        ? `Te ${pendientes === 1 ? "queda una misión" : `quedan ${pendientes} misiones`} para hoy.`
        : "Cumpliste las misiones de hoy. Lo que sigue suma puntaje y experiencia.";

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0">
          <motion.h1 initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="titular text-[36px] sm:text-[50px]">
            {saludo()}, {perfil.nombre}.
          </motion.h1>
          <p className="mt-3 text-[15.5px] text-niebla">{bajada}</p>
        </div>
        <Link
          href="/progreso"
          className="group flex items-center gap-4 rounded-xl border border-linea/60 bg-pizarra/40 py-3 pr-5 pl-4 transition-colors hover:border-sol/40"
          title="Ver tu progreso"
        >
          <p className="cifra text-[58px] leading-[0.8] font-black text-sol" aria-label={`Nivel ${n.nivel}`}>
            {n.nivel}
          </p>
          <div className="w-44">
            <p className="text-[13.5px] font-semibold">
              {rangoDe(n.nivel)}, nivel {n.nivel}
            </p>
            <BarraProgreso valor={n.progreso * 100} color="var(--color-sol)" className="mt-2" alto={5} />
            <p className="mt-1.5 flex justify-between text-[11.5px] text-niebla">
              <span className="tabular">{n.hasta - xp} XP al {n.nivel + 1}</span>
              {racha > 0 ? (
                <span className="inline-flex items-center gap-1 text-sol">
                  <Flame size={12} /> {racha} {racha === 1 ? "día" : "días"}
                </span>
              ) : (
                <span>
                  {logros.length} {logros.length === 1 ? "logro" : "logros"}
                </span>
              )}
            </p>
          </div>
        </Link>
      </header>

      {enCurso && casoEnCurso && (
        <Link
          href={`/sala/${casoEnCurso.id}?sesion=${enCurso.id}`}
          className="group relative flex items-center gap-4 overflow-hidden rounded-xl border border-celeste/35 bg-celeste/[0.07] py-4 pr-5 pl-6 transition-colors hover:bg-celeste/[0.11]"
        >
          <span className="absolute inset-y-0 left-0 w-1 bg-celeste" aria-hidden />
          <RotateCcw className="shrink-0 text-celeste" size={20} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Tenés una audiencia sin terminar</p>
            <p className="truncate text-sm text-niebla">
              {casoEnCurso.titulo}: {describirPaso(casoEnCurso, pasosDeSesion(casoEnCurso, enCurso)[enCurso.pasoIdx] ?? { kind: "apertura" })}
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-celeste">
            Retomar <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}

      {ofrecerTutorial && (
        <section className="relative overflow-hidden rounded-xl border border-oro/70 bg-[linear-gradient(110deg,color-mix(in_oklab,var(--color-oro)_16%,transparent),transparent_60%)] p-6">
          <div className="flex flex-wrap items-center gap-5">
            <div className="grid size-14 place-items-center rounded-xl bg-oro text-papel">
              <GraduationCap size={28} />
            </div>
            <div className="min-w-[14rem] flex-1">
              <h2 className="ancho text-xl font-bold">Tu primera audiencia, en cinco minutos</h2>
              <p className="mt-1 text-sm text-niebla">Un tutorial jugable: alegás, interrogás, objetás y ganás un caso corto. Sin forma de perder.</p>
            </div>
            <BotonLink href="/tutorial" className="bg-oro px-6 py-3 !text-papel shadow-none hover:bg-oro hover:brightness-105">
              <Play size={16} /> Empezar el tutorial
            </BotonLink>
          </div>
        </section>
      )}

      {tutorial?.hecho && !diagnosticoHecho && historial.length === 0 && (
        <Link href="/diagnostico" className="group flex items-center gap-4 rounded-xl border border-linea/70 bg-pizarra/55 p-4 transition-colors hover:border-celeste/60">
          <Target className="text-celeste" size={20} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Calibrá tu perfil en dos minutos</p>
            <p className="text-sm text-niebla">Ocho preguntas para ajustar tus habilidades de partida y tu primer rival.</p>
          </div>
          <ArrowRight size={16} className="text-celeste transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {/* Qué hace la IA en la app: que se sepa antes de entrar. Sin IA (motor demo), no se muestra. */}
      {estadoIA?.ia && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-violeta/30 bg-violeta/[0.05] px-4 py-3 text-[13.5px] leading-snug">
          <SelloIA texto="Con IA" modelo={estadoIA.modelo} />
          <p className="min-w-0 flex-1">
            Testigos, contraparte y tribunal los interpreta <span className="font-semibold">{estadoIA.modelo ?? "Claude"}</span> en tiempo real.{" "}
            <span className="text-niebla">
              Antes de entrar podés revisar tu estrategia con IA, en la sala pedir pistas y en el informe ver cómo lo haría un experto.
            </span>
          </p>
        </div>
      )}

      {/* La próxima audiencia: el expediente sobre el escritorio y el cruce con la contraparte. */}
      <section aria-labelledby="proxima">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="proxima" className="ancho text-[20px] font-bold">
            Tu próxima audiencia
          </h2>
          <Chip tono="celeste">{historial.length ? `Para trabajar ${DIMENSIONES[debil].nombre.toLowerCase()}` : "Primera audiencia"}</Chip>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <motion.div className="min-w-0" initial={{ opacity: 0, y: 12, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
            <Caratula caso={rec.caso} pila />
            <p className="mt-5 text-[14px] text-niebla">{rec.motivo}</p>
          </motion.div>

          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-linea/60 bg-pizarra/55 p-5">
              <div className="flex items-center gap-3">
                <Retrato nombre={perfil.nombre} color="var(--color-celeste)" tam={44} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-celeste">Tu parte · {FUEROS[rec.caso.fuero].partes.A.toLowerCase()}</p>
                  <p className="truncate font-semibold">{perfil.nombre}</p>
                </div>
                <Puntaje valor={elo} />
              </div>
              <div className="my-3 flex items-center gap-3 text-[11.5px] text-niebla" aria-hidden>
                <span className="h-px flex-1 bg-linea" />
                contra
                <span className="h-px flex-1 bg-linea" />
              </div>
              <div className="flex items-center gap-3">
                <Retrato nombre={rival.nombre} color={rival.color} tam={44} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-sello-claro">{rival.apodo}</p>
                  <p className="truncate font-semibold">{rival.nombre}</p>
                </div>
                <Puntaje valor={rival.elo} />
              </div>
              <p className="mt-3 text-[13.5px] italic text-niebla">“{rival.frase}”</p>
              <p className="mt-4 flex items-center gap-2 border-t border-linea/60 pt-3 text-[12.5px] text-niebla">
                <span className="size-2 rounded-full bg-violeta" aria-hidden />
                Preside {juez.nombre}, {juez.perfil.toLowerCase()}
              </p>
              {/* Mientras se ofrece el tutorial, el llamado principal es el tutorial: la sala queda como segunda opción. */}
              <Boton onClick={() => empezar()} variante={ofrecerTutorial ? "secundario" : undefined} className="mt-4 w-full py-3 text-[15px]">
                <Zap size={16} /> Entrar a la sala
              </Boton>
              <Link href={`/sala/${rec.caso.id}?rival=${rival.id}`} className="tactil mt-2.5 block text-center text-[12.5px] text-niebla hover:text-papel">
                Elegir parte, rival y tribunal
              </Link>
            </div>

            {escenaSugerida && (
              <button
                onClick={() => empezar(escenaSugerida.idx)}
                className="group flex w-full items-center gap-3 rounded-xl border border-dashed border-linea px-4 py-3 text-left transition-colors hover:border-sol/60"
              >
                <Clock size={16} className="shrink-0 text-sol" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">¿Poco tiempo? Escena de 3 minutos</span>
                  <span className="block truncate text-xs text-niebla">
                    {escenaSugerida.nombre}. {escenaSugerida.detalle}
                  </span>
                </span>
                <Play size={14} className="text-niebla transition-colors group-hover:text-sol" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
        <Panel plano titulo="Agenda de hoy" accion={<span className="text-xs text-niebla">Se renueva cada día</span>}>
          <ul className="flex flex-col gap-3.5">
            {misiones?.items.map((m) => (
              <li key={m.id} className="flex items-start gap-3">
                <span
                  className={cx(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] border",
                    m.completada ? "border-ruda bg-ruda text-tinta" : "border-linea bg-tinta-hondo/60",
                  )}
                >
                  {m.completada && <Check size={12} strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cx("text-sm", m.completada && "text-niebla line-through")}>{m.texto}</p>
                  {m.meta > 1 && !m.completada && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <BarraProgreso valor={(m.progreso / m.meta) * 100} alto={3} />
                      <span className="text-[11px] tabular text-niebla">
                        {m.progreso}/{m.meta}
                      </span>
                    </div>
                  )}
                </div>
                <span className="cifra text-[13px] font-bold text-sol">+{m.xp}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {/* En lugar del hexágono (que está en Progreso), la dimensión más floja y cómo entrenarla. */}
        <Panel plano titulo="Para mejorar" accion={<Link href="/progreso" className="tactil text-xs text-celeste hover:underline">Ver tu perfil</Link>}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold">{DIMENSIONES[debil].nombre}</p>
            <p className="cifra text-[22px] font-bold text-sol">{Math.round(habilidades[debil].valor)}</p>
          </div>
          <BarraProgreso valor={habilidades[debil].valor} color="var(--color-sol)" className="mt-2" alto={5} />
          <p className="mt-2.5 text-sm text-niebla">
            Es tu dimensión más baja. {DIMENSIONES[debil].descripcion}
          </p>
          {drill ? (
            <BotonLink href={drill.href} variante="secundario" className="mt-4">
              <Zap size={15} /> Entrenar con {drill.nombre}
            </BotonLink>
          ) : (
            <Link href="/guia#rubrica" className="tactil mt-3 inline-flex items-center gap-1 text-sm text-celeste hover:underline">
              Qué pide cada nivel <ArrowRight size={14} />
            </Link>
          )}
        </Panel>

        <Panel plano titulo="Lo que tus rivales saben de vos">
          {activos.length ? (
            <ul className="flex flex-col gap-3.5">
              {activos.slice(0, 4).map((p) => (
                <li key={p} className="flex gap-3 text-sm">
                  <Eye size={16} className="mt-0.5 shrink-0 text-sello" />
                  <div>
                    <p>{PATRONES[p].texto}</p>
                    <p className="mt-0.5 text-xs text-niebla">{PATRONES[p].consejo}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm leading-relaxed text-niebla">
              Todavía nada. Desde el tercer rival, la contraparte estudia tus audiencias y ataca tus hábitos: preguntas sugestivas, objeciones que no hacés, alegatos sin prueba. Corregilos y desaparecen de esta lista.
            </p>
          )}
        </Panel>
      </div>

      <Panel plano titulo="Libro de audiencias" accion={historial.length > 0 && <span className="text-xs text-niebla">Las últimas {Math.min(6, historial.length)}</span>}>
        {historial.length ? (
          <ol className="flex flex-col">
            {historial.slice(0, 6).map((h, i) => {
              const delta = h.eloDespues - h.eloAntes;
              const resultado = h.tipo === "escena" ? "Escena" : h.resultado === "victoria" ? "Favorable" : h.resultado === "derrota" ? "Adverso" : "Parcial";
              return (
                <li key={h.id} className={cx(i > 0 && "border-t border-linea/40")}>
                  <Link
                    href={`/informe/${h.id}`}
                    className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-lg px-2 py-3 transition-colors hover:bg-pizarra/60 sm:grid-cols-[3.5rem_minmax(0,1fr)_6rem_3.5rem_3rem]"
                  >
                    <span className="font-maquina text-[12px] text-niebla">{FECHA.format(h.fecha)}</span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <Solapa fuero={h.fuero} />
                        <span className="truncate text-sm">{casoDe(cat, h.casoId, casosIA)?.titulo ?? h.caratula}</span>
                      </span>
                      <span className="block truncate pl-[17px] text-xs text-niebla">
                        {h.tipo === "escena" ? h.escenaNombre : `${FUEROS[h.fuero].nombre}, ${FUEROS[h.fuero].partes[h.parte].toLowerCase()}`}
                      </span>
                    </span>
                    <span
                      className={cx(
                        "hidden text-[12.5px] font-semibold sm:block",
                        h.tipo === "escena" ? "text-sol" : h.resultado === "victoria" ? "text-ruda" : h.resultado === "derrota" ? "text-sello-claro" : "text-sol",
                      )}
                    >
                      {resultado}
                    </span>
                    <span className="hidden text-right cifra text-[15px] font-semibold sm:block">{h.puntaje}</span>
                    <span className={cx("text-right cifra text-[14px] font-semibold", delta > 0 ? "text-ruda" : delta < 0 ? "text-sello-claro" : "text-niebla")}>
                      {delta > 0 ? "+" : ""}
                      {delta}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-sm text-niebla">Acá queda registrada cada audiencia, con su resultado y lo que movió tu puntaje.</p>
        )}
      </Panel>
    </div>
  );
}
