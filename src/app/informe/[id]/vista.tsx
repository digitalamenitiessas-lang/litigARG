"use client";

import { ArrowRight, Eye, Mic, Printer, RotateCcw, ScrollText, Sparkles, Zap } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { ConGlosario } from "@/components/glosario";
import { BotonIA, PensandoIA, SelloIA, useEstadoIA } from "@/components/ia";
import { InsigniaCalidad } from "@/components/sala/acta";
import { Logo, Membrete } from "@/components/shell";
import { Mapa, Recorrido } from "@/components/sala/mapa";
import { Boton, BotonLink, Chip, Panel, Retrato, Sello, Solapa, cx } from "@/components/ui";
import { dimensionMasDebil, patronesActivos } from "@/lib/adaptativo";
import { FUEROS } from "@/lib/casos";
import { casoDe, contextoCatedra } from "@/lib/catalogo";
import { useCatalogo } from "@/lib/catedra";
import { ES_SV } from "@/lib/edicion";
import { institucion } from "@/lib/institucion";
import { DIMENSIONES, PATRONES } from "@/lib/gamificacion";
import { dimensionesDePaso, escenasDisponibles, nombreEscena, nuevaSesion, pasoCompleto } from "@/lib/motor";
import { juezPorId, rivalPorId } from "@/lib/npcs";
import { resumenOral } from "@/lib/oratoria";
import { nivelDe } from "@/lib/rubrica";
import { citaCorta, fundamentoObjecion } from "@/lib/fundamentos";
import { DRILL_DE } from "@/lib/drills";
import type { ExpertoRespuesta } from "@/lib/ia/experto";
import { MOTIVOS, construirPasos, nombreResolucion, tribunalDe } from "@/lib/procedimiento";
import { ruta } from "@/lib/ruta";
import { useStore } from "@/lib/store";
import { estadoTeoria } from "@/lib/teoria";
import type { Caso, EntradaActa, MotivoObjecion, Sesion } from "@/lib/types";

export default function Informe() {
  return (
    <Suspense fallback={null}>
      <InformeCliente />
    </Suspense>
  );
}

function InformeCliente() {
  const { id } = useParams<{ id: string }>();
  const sesion = useStore((s) => s.sesiones[id]);
  const resumen = useStore((s) => s.historial.find((h) => h.id === id));
  const casosIA = useStore((s) => s.casosIA);
  const cat = useCatalogo();
  const habilidades = useStore((s) => s.habilidades);
  const patrones = useStore((s) => s.patrones);
  const nombrePerfil = useStore((s) => s.perfil?.nombre ?? "");

  if (!resumen) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-semibold">No encontramos este informe.</p>
        <BotonLink href="/" className="mt-5">
          Ir al despacho
        </BotonLink>
      </div>
    );
  }

  const caso = casoDe(cat, resumen.casoId, casosIA);
  const ev = sesion?.evaluacion;
  const rival = rivalPorId(resumen.rivalId);
  const juez = sesion ? juezPorId(sesion.juezId) : null;
  const f = FUEROS[resumen.fuero];
  const escena = resumen.tipo === "escena";
  const delta = resumen.eloDespues - resumen.eloAntes;
  const debil = dimensionMasDebil(habilidades);
  const drill = DRILL_DE[debil];
  const aprendidos = patronesActivos(patrones);
  const pasoEscena = escena && caso && sesion?.escena !== undefined ? construirPasos(caso)[sesion.escena] : null;
  const ejercitadas = pasoEscena && sesion ? dimensionesDePaso(pasoEscena, sesion.parte) : null;
  const dimensiones = ev ? (ejercitadas ? ev.dimensiones.filter((d) => ejercitadas.includes(d.id)) : ev.dimensiones) : [];
  const titular = escena
    ? resumen.resultado === "victoria"
      ? "Escena lograda"
      : resumen.resultado === "empate"
        ? "Escena aceptable"
        : "Escena para repetir"
    : resumen.resultado === "victoria"
      ? "Fallo favorable"
      : resumen.resultado === "derrota"
        ? "Fallo adverso"
        : "Fallo parcial";
  // Quién escribió la devolución y la sentencia. Las sesiones anteriores a evaluacionMotor solo guardan el motor de la audiencia.
  const escritaConIA = Boolean(ev) && (sesion?.evaluacionMotor ?? sesion?.motor) === "ia";
  const orales = sesion ? sesion.acta.filter((e) => e.hablante === sesion.parte && e.oral) : [];
  const hayMomentos = sesion?.acta.some((e) => (e.hablante === sesion.parte && (e.calidad === "brillante" || e.calidad === "error")) || Boolean(e.perdida)) ?? false;
  const secciones = (
    [
      [true, "devolucion", ev ? "Devolución" : "Siguiente paso"],
      [ev, "sentencia", ES_SV ? (escena ? "Del tribunal" : nombreResolucion(caso, resumen.fuero)) : resumen.fuero === "penal" ? "Veredicto" : escena ? "Del tribunal" : "Sentencia"],
      [sesion && caso && hayMomentos, "momentos", "Momentos clave"],
      [sesion && caso && !escena, "teoria", "Tu teoría del caso"],
      [ev, "rubrica", "Rúbrica"],
      [sesion, "acta", "Acta"],
    ] as const
  )
    .filter(([si]) => Boolean(si))
    .map(([, id, nombre]) => [id, nombre] as const);

  return (
    <div className="flex flex-col gap-8">
      {/* Solo en papel: el membrete y de quién es el informe. */}
      <div className="hidden items-end justify-between gap-6 border-b border-linea pb-4 print:flex">
        {institucion ? <Membrete /> : <Logo />}
        <p className="text-right text-[12px] leading-snug text-niebla">
          Informe de audiencia simulada
          <br />
          <span className="font-semibold text-papel">{nombrePerfil}</span>
          <br />
          {new Date(resumen.fecha).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="flex items-center gap-2 text-sm text-niebla">
            <Solapa fuero={resumen.fuero} />
            {escena ? `Escena: ${resumen.escenaNombre ?? ""}` : f.audiencia}. {caso?.titulo ?? resumen.caratula}
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`titular mt-2 text-[46px] sm:text-[64px] ${resumen.resultado === "victoria" ? "text-ruda" : resumen.resultado === "derrota" ? "text-sello" : "text-sol"}`}
          >
            {titular}
          </motion.h1>
          <div className="mt-3 flex items-center gap-2 text-niebla">
            <Retrato nombre={rival.nombre} color={rival.color} tam={24} />
            <span>
              Contra {rival.nombre}, {rival.apodo.toLowerCase()}. Litigaste como {f.partes[resumen.parte].toLowerCase()}.
            </span>
          </div>
        </div>
        <div className="flex flex-col items-start gap-4 sm:items-end">
        <dl className="flex gap-7 sm:gap-9">
          <div>
            <dt className="text-[12px] text-niebla">Desempeño</dt>
            <dd className="cifra text-[44px] leading-none font-bold">
              {resumen.puntaje}
              <span className="text-[18px] font-medium text-niebla">/100</span>
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-niebla">Experiencia</dt>
            <dd className="cifra text-[44px] leading-none font-bold text-sol">+{resumen.xp}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-niebla">{escena ? "Puntaje (práctica)" : "Puntaje"}</dt>
            {escena ? (
              <dd className="cifra text-[44px] leading-none font-bold text-niebla">{resumen.eloDespues}</dd>
            ) : (
              <dd className={`cifra text-[44px] leading-none font-bold ${delta > 0 ? "text-ruda" : delta < 0 ? "text-sello-claro" : "text-niebla"}`}>
                {delta > 0 ? "+" : ""}
                {delta}
                <span className="ml-1.5 text-[18px] font-medium text-niebla">{resumen.eloDespues}</span>
              </dd>
            )}
          </div>
        </dl>
        <Boton variante="secundario" onClick={() => window.print()} className="px-3 py-1.5 text-[13px] print:hidden">
          <Printer size={15} /> Imprimir o guardar en PDF
        </Boton>
        </div>
      </header>

      {/* Índice del informe: en pantallas grandes queda fijo arriba mientras se recorre. */}
      {secciones.length > 2 && (
        <nav aria-label="Secciones del informe" className="sin-barra z-10 print:hidden -mx-2 -my-4 flex gap-1 overflow-x-auto border-b border-linea/60 bg-tinta/90 px-2 py-2 backdrop-blur lg:sticky lg:top-0">
          {secciones.map(([id, nombre]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap text-niebla transition-colors hover:bg-pizarra-claro hover:text-papel">
              {nombre}
            </a>
          ))}
        </nav>
      )}

      {/* Primero lo que enseña: la devolución y qué hacer ahora. La sentencia, al lado (o debajo, en el celular), resumida. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel plano id="devolucion" titulo={ev ? "Tu devolución" : "Siguiente paso"} accion={escritaConIA && <SelloIA texto="Escrita con IA" />}>
          {ev && (
            <>
              <p className="text-[15px] leading-relaxed">{ev.resumen}</p>
              <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold text-ruda">Lo que hiciste bien</p>
                  <ul className="flex flex-col gap-2 text-sm">
                    {ev.fortalezas.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold text-sol">Para la próxima</p>
                  <ul className="flex flex-col gap-2 text-sm">
                    {ev.aMejorar.map((x, i) => (
                      <li key={i}>
                        <ConGlosario texto={x} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
          <div id="siguiente" className={cx("scroll-mt-20", ev && "mt-5 border-t border-linea/60 pt-4")}>
            {ev && <p className="mb-1 text-xs font-semibold text-celeste">Siguiente paso</p>}
            <p className="text-sm text-niebla">
              Tu dimensión más baja hoy es <span className="text-papel">{DIMENSIONES[debil].nombre.toLowerCase()}</span>. {DIMENSIONES[debil].descripcion}
            </p>
            <div className="mt-4 flex flex-wrap gap-3 print:hidden">
              {drill && (
                <BotonLink href={drill.href}>
                  <Zap size={16} /> Entrenar con {drill.nombre}
                </BotonLink>
              )}
              {caso && (
                <BotonLink href={`/sala/${caso.id}${escena && sesion?.escena !== undefined ? `?escena=${sesion.escena}` : ""}`} variante={drill ? "secundario" : undefined}>
                  <RotateCcw size={16} /> {escena ? "Repetir la escena" : "Litigar de nuevo"}
                </BotonLink>
              )}
              <Link href="/" className="inline-flex items-center gap-1 px-2 py-2.5 text-sm text-celeste hover:underline">
                Volver al despacho <ArrowRight size={14} />
              </Link>
            </div>
            {sesion && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Chip tono="ruda">{sesion.stats.objecionesAcertadas} objeciones acertadas</Chip>
                {sesion.stats.objecionesPerdidas > 0 && <Chip tono="sol">{sesion.stats.objecionesPerdidas} objeciones que se te pasaron</Chip>}
                {sesion.stats.objecionesErradas > 0 && <Chip tono="sello">{sesion.stats.objecionesErradas} objeciones rechazadas</Chip>}
                <Chip tono="celeste">{sesion.stats.citasVerificadas} citas verificadas</Chip>
                {sesion.stats.sugestivasEnDirecto > 0 && <Chip tono="sol">{sesion.stats.sugestivasEnDirecto} sugestivas en directo</Chip>}
              </div>
            )}
          </div>
        </Panel>

        {ev && (
          <SentenciaPapel
            id="sentencia"
            fuero={resumen.fuero}
            rotulo={escena ? "Devolución del tribunal" : ES_SV ? nombreResolucion(caso, resumen.fuero) : resumen.fuero === "penal" ? "Veredicto" : "Sentencia"}
            caratula={resumen.caratula}
            texto={ev.sentencia.texto}
            sello={titular}
            firma={juez ? { nombre: juez.nombre, cargo: ES_SV ? tribunalDe(caso ?? { fuero: resumen.fuero }) : resumen.fuero === "penal" ? "Tribunal de juicio" : "Juzgado" } : null}
            conIA={escritaConIA}
          />
        )}
      </div>

      {sesion && caso && <MomentosClave sesion={sesion} caso={caso} />}

      {sesion && caso && !escena && <TeoriaFinal sesion={sesion} caso={caso} />}

      {ev && (
        <Panel
          plano
          id="rubrica"
          titulo={escena ? "Rúbrica de la escena" : "Rúbrica de la audiencia"}
          accion={
            <Link href="/guia#rubrica" className="text-xs text-celeste hover:underline print:hidden">
              Qué mide cada nivel
            </Link>
          }
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 md:grid-cols-2">
            {dimensiones.map((d, i) => (
              <motion.div key={d.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 * i }}>
                <div className="flex items-baseline justify-between">
                  <p className="font-semibold">{DIMENSIONES[d.id].nombre}</p>
                  <p className="cifra text-[22px] font-bold">
                    {d.puntaje}
                    <span className="text-sm font-normal text-niebla">/5</span>
                  </p>
                </div>
                <div className="mt-1.5 flex gap-1" aria-hidden>
                  {[1, 2, 3, 4, 5].map((k) => (
                    <span
                      key={k}
                      className="h-1.5 flex-1 rounded-full"
                      style={{
                        background:
                          k <= d.puntaje
                            ? d.puntaje >= 4
                              ? "var(--color-ruda)"
                              : d.puntaje >= 3
                                ? "var(--color-celeste)"
                                : d.puntaje >= 2
                                  ? "var(--color-sol)"
                                  : "var(--color-sello)"
                            : "var(--color-linea)",
                      }}
                    />
                  ))}
                </div>
                <p className="mt-2 text-[13px]">
                  <span className="font-semibold">Nivel {d.puntaje}.</span> <span className="text-niebla">{nivelDe(d.id, d.puntaje)}</span>
                </p>
                <p className="mt-2 border-l-2 border-linea pl-3 text-[13px] italic text-niebla">{d.evidencia}</p>
                <p className="mt-1.5 text-[13.5px]">
                  <ConGlosario texto={d.mejora} />
                </p>
                {d.puntaje < 5 && (
                  <p className="mt-1.5 text-[12.5px] text-niebla">
                    <span className="font-semibold text-ruda">Para el nivel {d.puntaje + 1}:</span> {nivelDe(d.id, d.puntaje + 1)}
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        </Panel>
      )}

      {orales.length > 0 && (
        <Panel plano titulo="Oratoria">
          <ul className="flex flex-col gap-3">
            {orales.map((e) => (
              <li key={e.id} className="flex items-start gap-3 text-sm">
                <Mic size={16} className={e.oral!.segundos > e.oral!.limite ? "mt-0.5 text-sello" : "mt-0.5 text-celeste"} />
                <div>
                  <p>{resumenOral(e.oral!)}</p>
                  <p className="mt-0.5 text-xs text-niebla">
                    {e.oral!.segundos > e.oral!.limite
                      ? "Te pasaste del tiempo: en una audiencia real, el tribunal te pide que concluyas."
                      : e.oral!.muletillas.length >= 3
                        ? "Probá reemplazar las muletillas por pausas breves: también persuaden."
                        : e.oral!.dictado
                          ? "Buen manejo del tiempo y del ritmo."
                          : "Medición estimada a partir del texto. Usá el modo oral para medir tu exposición real."}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {sesion && <ActaCompleta sesion={sesion} caso={caso} />}

      <Panel plano titulo="Lo que tus rivales aprendieron">
        {aprendidos.length ? (
          <ul className="flex flex-col gap-3">
            {aprendidos.slice(0, 4).map((p) => (
              <li key={p} className="flex gap-3 text-sm">
                <Eye size={16} className="mt-0.5 shrink-0 text-sello" />
                <div>
                  <p>{PATRONES[p].texto}</p>
                  <p className="mt-0.5 text-xs text-niebla">Cómo corregirlo: {PATRONES[p].consejo}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-niebla">Esta vez no dejaste hábitos que la contraparte pueda explotar. Así se litiga.</p>
        )}
      </Panel>
    </div>
  );
}

/** La sentencia en papel. En pantalla se muestra el comienzo y se despliega a pedido; impresa, va completa. */
function SentenciaPapel({
  id,
  fuero,
  rotulo,
  caratula,
  texto,
  sello,
  firma,
  conIA,
}: {
  id: string;
  fuero: Caso["fuero"];
  rotulo: string;
  caratula: string;
  texto: string;
  sello: string;
  firma: { nombre: string; cargo: string } | null;
  /** La redactó Claude (si no, el motor demo): se aclara con una nota discreta. */
  conIA: boolean;
}) {
  const [abierta, setAbierta] = useState(false);
  const larga = texto.length > 420;
  return (
    <article
      id={id}
      data-fuero={fuero}
      className="papel cosido relative scroll-mt-20 self-start overflow-hidden rounded-[6px] border-t-[6px] border-[var(--papel-caratula)] py-6 pr-6 pl-10 shadow-[0_22px_44px_-20px_rgb(20_33_61/0.28)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-maquina text-[11px] text-carbon/70">{rotulo}</p>
        {conIA && (
          <p className="inline-flex items-center gap-1 text-[11px] text-carbon/60">
            <Sparkles size={11} className="text-violeta" aria-hidden /> Texto redactado con IA a partir del acta
          </p>
        )}
      </div>
      <div className="mt-2 border-t border-dashed border-carbon/25" />
      <h2 className="mt-3 font-maquina text-[14px] font-bold text-carbon">{caratula}</h2>
      <p className={cx("mt-4 whitespace-pre-wrap font-maquina text-[13.5px] leading-relaxed text-carbon/90", larga && !abierta && "line-clamp-6 print:line-clamp-none")}>{texto}</p>
      {larga && (
        <button
          type="button"
          onClick={() => setAbierta(!abierta)}
          aria-expanded={abierta}
          className="mt-2 font-maquina text-[12.5px] font-bold text-carbon underline underline-offset-2 hover:text-carbon/70 print:hidden"
        >
          {abierta ? "Mostrar menos" : "Leer el texto completo"}
        </button>
      )}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <Sello tono="tinta" animar rotar={-8} className="text-[15px] sm:text-[17px]">
          {sello}
        </Sello>
        {firma && (
          <p className="ml-auto text-right font-maquina text-[12.5px] text-carbon/80">
            <span className="mb-1 block border-t border-carbon/40 pt-1">{firma.nombre}</span>
            {firma.cargo}
          </p>
        )}
      </div>
    </article>
  );
}

/** Momentos clave: las jugadas brillantes, los errores y las objeciones perdidas, cada una repetible. */
function MomentosClave({ sesion, caso }: { sesion: Sesion; caso: Caso }) {
  const router = useRouter();
  const cat = useCatalogo();
  const cita = (m: MotivoObjecion) => {
    const c = citaCorta(fundamentoObjecion(caso.fuero, m, cat.normasPorId, caso.codigoProcesal).normas);
    return c ? ` (${c})` : "";
  };
  // El motivo que conviene repasar: el de la objeción que se pasó, o el de una objeción propia rechazada.
  const motivoARepasar = (e: EntradaActa) => e.perdida ?? (e.tipo === "objecion" && e.calidad === "error" ? e.motivo : undefined);
  const guardarSesion = useStore((s) => s.guardarSesion);
  const repetibles = new Set(escenasDisponibles(caso, sesion.parte).map((e) => e.idx));
  // Un mismo momento (misma intervención, mismo resultado) se muestra una sola vez.
  const vistos = new Set<string>();
  const momentos = sesion.acta.filter((e): e is EntradaActa => {
    if (!((e.hablante === sesion.parte && (e.calidad === "brillante" || e.calidad === "error")) || Boolean(e.perdida))) return false;
    const clave = `${e.paso}|${e.texto}|${e.calidad ?? ""}|${e.perdida ?? ""}`;
    if (vistos.has(clave)) return false;
    vistos.add(clave);
    return true;
  });
  const visibles = momentos.slice(0, 8);
  const pasos = construirPasos(caso);

  // "Cómo lo haría un experto": los errores y las objeciones perdidas que todavía no tienen su versión experta.
  const estadoIA = useEstadoIA();
  const forzarDemo = useStore((s) => s.ajustes.forzarDemo);
  const [consultando, setConsultando] = useState(false);
  const [errorIA, setErrorIA] = useState<string | null>(null);
  const expertos = sesion.expertos ?? {};
  const pendientes = visibles.filter((e) => (e.calidad === "error" || e.perdida) && !expertos[e.id]).slice(0, 6);
  const revisados = visibles.some((e) => expertos[e.id]);

  if (!momentos.length) return null;

  const repetir = (e: EntradaActa) => {
    const idx = pasoCompleto(sesion, e.paso);
    const s = nuevaSesion(caso, sesion.parte, sesion.rivalId, sesion.juezId, sesion.modo, { escena: idx, plan: sesion.plan });
    guardarSesion(s);
    router.push(`/sala/${caso.id}?sesion=${s.id}`);
  };

  const verExperto = async () => {
    setConsultando(true);
    setErrorIA(null);
    try {
      const plana = ({ id, hablante, nombre, texto, tipo, paso, motivo, haLugar }: EntradaActa) => ({
        id,
        hablante,
        nombre: nombre.slice(0, 200),
        texto: texto.slice(0, 6000),
        tipo,
        paso,
        motivo,
        haLugar,
      });
      // Lo que rodea cada momento en su misma etapa: las entradas previas más cercanas y lo que siguió.
      const delPaso = (xs: EntradaActa[], paso: number) => xs.filter((x) => x.paso === paso && x.hablante !== "mentor" && x.hablante !== "sistema");
      const res = await fetch(ruta("/api/experto"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caso,
          parteUsuario: sesion.parte,
          rivalId: sesion.rivalId,
          juezId: sesion.juezId,
          catedra: contextoCatedra(cat, caso, sesion.rivalId, sesion.juezId),
          momentos: pendientes.map((e) => {
            const i = sesion.acta.findIndex((x) => x.id === e.id);
            return {
              entrada: plana(e),
              paso: pasos[pasoCompleto(sesion, e.paso)],
              perdida: e.perdida,
              porque: e.porque?.slice(0, 1000),
              antes: delPaso(sesion.acta.slice(0, i), e.paso).slice(-4).map(plana),
              despues: delPaso(sesion.acta.slice(i + 1), e.paso).slice(0, 3).map(plana),
            };
          }),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as Partial<ExpertoRespuesta> & { error?: string };
      if (!res.ok || !json.expertos) throw new Error(json.error ?? "No se pudo consultar al experto. Probá de nuevo.");
      // Sobre la sesión más reciente del almacén: la de las props puede haber quedado vieja mientras se esperaba.
      const actual = useStore.getState().sesiones[sesion.id];
      if (actual) guardarSesion({ ...actual, expertos: { ...actual.expertos, ...json.expertos } });
    } catch (err) {
      setErrorIA(err instanceof Error ? err.message : "No se pudo consultar al experto. Probá de nuevo.");
    } finally {
      setConsultando(false);
    }
  };

  const accion = consultando ? (
    <PensandoIA texto="Claude está repasando tus momentos clave…" className="print:hidden" />
  ) : pendientes.length && estadoIA?.ia && !forzarDemo ? (
    <BotonIA onClick={verExperto} className="px-3 py-1.5 text-[13px] print:hidden">
      <Sparkles size={14} aria-hidden /> {revisados ? "Ver el resto con un experto" : "Ver cómo lo haría un experto"}
    </BotonIA>
  ) : revisados && !pendientes.length ? (
    <SelloIA texto="Ya revisado" className="print:hidden" />
  ) : null;

  return (
    <Panel plano id="momentos" titulo="Momentos clave" accion={accion}>
      {errorIA && (
        <p role="alert" className="mb-3 text-[13px] text-sello-claro print:hidden">
          {errorIA}
        </p>
      )}
      <ol className="flex flex-col divide-y divide-linea/60">
        {visibles.map((e) => {
          const idx = pasoCompleto(sesion, e.paso);
          const pasoNombre = pasos[idx] ? nombreEscena(caso, pasos[idx], sesion.parte) : "";
          const experto = expertos[e.id];
          return (
            // En el celular: la insignia y el botón arriba, el texto debajo a todo el ancho.
            <li key={e.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 py-3">
              <div className="shrink-0 pt-0.5 sm:w-28">
                {e.perdida ? (
                  <span className="inline-flex rounded-md bg-sol/15 px-1.5 py-px text-[11px] font-bold text-sol-tinta">?! objeción perdida</span>
                ) : (
                  e.calidad && <InsigniaCalidad calidad={e.calidad} />
                )}
              </div>
              <div className="order-last min-w-0 basis-full sm:order-none sm:basis-0 sm:flex-1">
                <p className="text-xs text-niebla">{pasoNombre}</p>
                <p className="mt-0.5 text-[14px]">“{e.texto.length > 160 ? `${e.texto.slice(0, 160)}…` : e.texto}”</p>
                <p className="mt-1 text-[13px] text-niebla">
                  {e.perdida ? `Era ${MOTIVOS[e.perdida].nombre.toLowerCase()}${cita(e.perdida)}. ` : ""}
                  {e.porque}
                  {motivoARepasar(e) && (
                    <>
                      {" "}
                      <Link href={`/guia#${motivoARepasar(e)}`} className="text-celeste hover:underline print:hidden">
                        Repasar este motivo
                      </Link>
                    </>
                  )}
                </p>
                {experto && (
                  <div className="mt-2.5 rounded-lg border border-violeta/25 bg-violeta/[0.05] px-3 py-2.5">
                    <p className="flex flex-wrap items-center gap-2 text-[12px] text-niebla">
                      <SelloIA texto="Experto" /> {e.perdida ? "Así había que objetar" : "Así lo haría un experto"}
                    </p>
                    <p className="mt-1.5 text-[14px] text-papel">“{experto.mejor}”</p>
                    <p className="mt-1 text-[13px] text-niebla">{experto.porque}</p>
                  </div>
                )}
              </div>
              {repetibles.has(idx) && (e.calidad === "error" || e.perdida) && (
                <Boton variante="secundario" className="ml-auto px-3 py-1.5 text-xs sm:ml-0 print:hidden" onClick={() => repetir(e)}>
                  <RotateCcw size={13} /> Repetir este momento
                </Boton>
              )}
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

const ROTULO: Record<string, string> = { juez: "Tribunal", testigo: "Testigo", sistema: "", mentor: "Mentor" };

/** El acta tal como quedó, agrupada por etapa. En pantalla se despliega a pedido; impresa, va completa. */
function ActaCompleta({ sesion, caso }: { sesion: Sesion; caso: Caso | undefined }) {
  const [abierta, setAbierta] = useState(false);
  const grupos: { paso: number; titulo: string; entradas: EntradaActa[] }[] = [];
  for (const e of sesion.acta) {
    if (e.hablante === "mentor") continue;
    const ultimo = grupos.at(-1);
    // La primera nota del sistema en cada paso es el nombre de la etapa; las demás son avisos dentro de ella.
    if (e.hablante === "sistema" && ultimo?.paso !== e.paso) {
      grupos.push({ paso: e.paso, titulo: e.texto, entradas: [] });
      continue;
    }
    if (ultimo?.paso === e.paso) ultimo.entradas.push(e);
    else grupos.push({ paso: e.paso, titulo: "", entradas: [e] });
  }
  const total = grupos.reduce((n, g) => n + g.entradas.length, 0);
  const quien = (e: EntradaActa) =>
    e.hablante === "A" || e.hablante === "B" ? `${e.nombre}${e.hablante === sesion.parte ? " (vos)" : ""}` : e.nombre || ROTULO[e.hablante];
  return (
    <Panel
      plano
      id="acta"
      titulo={
        <span className="flex items-center gap-2">
          <ScrollText size={16} className="text-niebla" /> Acta de la audiencia
        </span>
      }
      accion={
        <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta} className="text-[13px] font-semibold text-celeste hover:underline print:hidden">
          {abierta ? "Plegar el acta" : `Ver el acta completa (${total} intervenciones)`}
        </button>
      }
    >
      {!abierta && (
        <p className="text-sm text-niebla print:hidden">
          Todo lo que se dijo en {caso?.titulo ? `«${caso.titulo}»` : "la audiencia"}, en orden y con la valoración de cada intervención tuya. Al imprimir el informe, el acta va completa.
        </p>
      )}
      <div className={cx("flex flex-col gap-6", !abierta && "hidden print:flex")}>
        {grupos.map((g, i) => (
          <section key={`${g.paso}-${i}`} className="break-inside-auto">
            {g.titulo && <h3 className="mb-2 text-[13px] font-semibold text-niebla">{g.titulo}</h3>}
            <ol className="flex flex-col gap-2.5 border-l border-linea pl-4">
              {g.entradas.map((e) => {
                const propia = e.hablante === sesion.parte;
                return (
                  <li key={e.id} className={cx("break-inside-avoid text-[14px] leading-relaxed", e.hablante === "sistema" && "italic text-niebla")}>
                    {e.hablante !== "sistema" && <span className={cx("mr-1.5 font-semibold", propia ? "text-celeste" : "text-papel")}>{quien(e)}:</span>}
                    {e.tipo === "veredicto" ? <span className="whitespace-pre-wrap">{e.texto}</span> : e.texto}
                    {(e.calidad || e.perdida) && (
                      <span className="ml-2 inline-flex translate-y-[-1px] align-middle">
                        {e.perdida ? (
                          <span className="rounded-md bg-sol/15 px-1.5 py-px text-[11px] font-bold text-sol-tinta">?! objeción perdida</span>
                        ) : (
                          propia && e.calidad && <InsigniaCalidad calidad={e.calidad} />
                        )}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </Panel>
  );
}

/** El mapa de la teoría del caso tal como quedó, y cómo se movió cada proposición (a pedido en pantalla; completo al imprimir). */
function TeoriaFinal({ sesion, caso }: { sesion: Sesion; caso: Caso }) {
  const [verRecorrido, setVerRecorrido] = useState(false);
  const mapa = estadoTeoria(caso, sesion.parte, sesion.acta, sesion.plan);
  const acreditadas = mapa.filter((e) => e.estado === "acreditada").length;
  const caidas = mapa.filter((e) => e.estado === "caida").length;
  const sinAlegar = mapa.filter((e) => !e.alegada).length;
  const lectura = [
    `${acreditadas} de ${mapa.length} proposiciones quedaron acreditadas`,
    caidas ? `${caidas} se ${caidas === 1 ? "cayó" : "cayeron"}` : null,
    sinAlegar ? `${sinAlegar} no ${sinAlegar === 1 ? "llegó" : "llegaron"} al alegato final` : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <section id="teoria" className="scroll-mt-20 rounded-2xl border border-linea bg-tinta-hondo px-4 py-5 sm:px-6 sm:py-6">
      <Mapa
        caso={caso}
        estados={mapa}
        final
        titulo="Tu teoría del caso, al final"
        pie={
          <div className="flex flex-col gap-4 border-t border-linea pt-4">
            <p className="text-[15px] font-semibold">{lectura}.</p>
            <button
              type="button"
              onClick={() => setVerRecorrido(!verRecorrido)}
              aria-expanded={verRecorrido}
              className="self-start text-[13px] font-semibold text-celeste hover:underline print:hidden"
            >
              {verRecorrido ? "Ocultar el recorrido" : "Ver cómo se movió cada proposición"}
            </button>
            <div className={cx(!verRecorrido && "hidden print:block")}>
              <Recorrido estados={mapa} />
            </div>
          </div>
        }
      />
    </section>
  );
}
