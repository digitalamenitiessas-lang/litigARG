"use client";

import { ChevronDown, ChevronRight, Download, Info, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Cargando, Retrato, Solapa, cx } from "@/components/ui";
import { useCatedra } from "@/lib/catedra";
import { comisionDeEjemplo } from "@/lib/comision-ejemplo";
import { darDeBaja, estudiantesDe, type FilaEstudiante } from "@/lib/cuenta";
import { DIMENSIONES, DIMENSIONES_LISTA } from "@/lib/gamificacion";
import { descargarPlanilla, planillaPorAudiencia, planillaPorEstudiante } from "@/lib/planilla";
import { NOMBRE_ESTADO } from "@/lib/teoria";
import type { PatronId, ResumenSesion } from "@/lib/types";
import { Bloque } from "./controles";
import { Cuadro, HABITO, InformeEstudiante, RESULTADO } from "./informe-estudiante";

/** Inscriptos del curso y lo que practicaron con sus reglas. Sin curso en una cuenta, una comisión de ejemplo rotulada como tal. */
export function Estudiantes() {
  const curso = useCatedra((s) => s.cursoDocente);
  const nombreLocal = useCatedra((s) => s.ajustes?.curso);
  if (!curso) return <ComisionEjemplo nombre={nombreLocal || "tu curso"} />;
  return <Lista key={curso.id} cursoId={curso.id} nombre={curso.nombre} codigo={curso.codigo} />;
}

function ComisionEjemplo({ nombre }: { nombre: string }) {
  const [filas] = useState(() => comisionDeEjemplo());
  return (
    <div className="flex flex-col gap-6">
      <p className="flex items-start gap-2.5 rounded-xl border border-violeta/30 bg-violeta/[0.06] px-4 py-3 text-[13.5px] leading-relaxed">
        <Info size={16} className="mt-0.5 shrink-0 text-violeta" />
        <span>
          <span className="font-semibold">Comisión de ejemplo, con estudiantes ficticios.</span> Así se ve el seguimiento de {nombre} cuando los estudiantes se inscriben con
          el código del curso: cada audiencia que cierran aparece acá.
        </span>
      </p>
      <Seguimiento filas={filas} nombre={nombre} />
    </div>
  );
}

function Lista({ cursoId, nombre, codigo }: { cursoId: string; nombre: string; codigo: string }) {
  const [filas, setFilas] = useState<FilaEstudiante[] | string | null>(null);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    let vigente = true;
    void estudiantesDe(cursoId).then((r) => vigente && setFilas(r));
    return () => {
      vigente = false;
    };
  }, [cursoId, vuelta]);

  return (
    <Seguimiento
      filas={filas}
      nombre={nombre}
      codigo={codigo}
      onActualizar={() => setVuelta((v) => v + 1)}
      onBaja={async (f) => {
        if (!window.confirm(`¿Dar de baja a ${f.nombre} de ${nombre}? Deja de recibir las reglas del curso y no vas a ver sus resultados nuevos.`)) return;
        const error = await darDeBaja(cursoId, f.id);
        if (error) window.alert(error);
        else setVuelta((v) => v + 1);
      }}
    />
  );
}

function Seguimiento({
  filas,
  nombre,
  codigo,
  onActualizar,
  onBaja,
}: {
  filas: FilaEstudiante[] | string | null;
  nombre: string;
  codigo?: string;
  onActualizar?: () => void;
  onBaja?: (f: FilaEstudiante) => void;
}) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const [informe, setInforme] = useState<{ fila: FilaEstudiante; r: ResumenSesion } | null>(null);
  const cerrarInforme = useCallback(() => setInforme(null), []);
  const ordenadas = Array.isArray(filas) ? [...filas].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")) : [];
  const completas = ordenadas.flatMap((f) => f.resultados.filter((r) => r.tipo !== "escena"));

  return (
    <>
    {Array.isArray(filas) && filas.length > 0 && <Panorama filas={filas} />}
    <Bloque
      titulo="Estudiantes"
      bajada={`Inscriptos en ${nombre} y lo que practicaron con las reglas del curso. Se actualiza cada vez que cierran una audiencia.`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-niebla">
        {Array.isArray(filas) && (
          <p>
            {filas.length} {filas.length === 1 ? "inscripto" : "inscriptos"} · {completas.length} {completas.length === 1 ? "audiencia completa" : "audiencias completas"}
            {completas.length > 0 && ` · promedio ${Math.round(completas.reduce((a, r) => a + r.puntaje, 0) / completas.length)}/100`}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {ordenadas.length > 0 && (
            <span className="flex items-center gap-1.5">
              <Download size={13} aria-hidden />
              <span>Planilla:</span>
              <button
                type="button"
                onClick={() => descargarPlanilla(`${nombre} - por estudiante`, (idioma) => planillaPorEstudiante(ordenadas, idioma))}
                title="Una fila por estudiante, para cargar notas (CSV para Excel)"
                aria-label="Descargar la planilla por estudiante"
                className="tactil font-semibold text-celeste underline-offset-2 hover:underline"
              >
                por estudiante
              </button>
              <span aria-hidden>·</span>
              <button
                type="button"
                onClick={() => descargarPlanilla(`${nombre} - por audiencia`, () => planillaPorAudiencia(ordenadas, HABITO))}
                title="Una fila por audiencia, con habilidades y hábitos observados (CSV para Excel)"
                aria-label="Descargar la planilla por audiencia"
                className="tactil font-semibold text-celeste underline-offset-2 hover:underline"
              >
                por audiencia
              </button>
            </span>
          )}
          {onActualizar && (
            <button type="button" onClick={onActualizar} className="tactil flex items-center gap-1.5 hover:text-papel">
              <RefreshCw size={13} /> Actualizar
            </button>
          )}
        </div>
      </div>

      {filas === null && <Cargando texto="Cargando la lista" />}
      {typeof filas === "string" && (
        <p role="alert" className="text-[13.5px] text-sello-claro">
          {filas}
        </p>
      )}
      {Array.isArray(filas) && filas.length === 0 && codigo && (
        <p className="max-w-[60ch] text-[14px] leading-relaxed">
          Todavía no se inscribió nadie. Pasales el código <span className="font-maquina font-bold tracking-[0.2em] text-violeta-claro">{codigo}</span>: lo cargan en Cuenta, con su
          sesión iniciada.
        </p>
      )}

      {ordenadas.length > 0 && (
        <ul className="flex flex-col divide-y divide-linea/50 border-y border-linea/50">
          {ordenadas.map((f) => {
            const completasF = f.resultados.filter((r) => r.tipo !== "escena");
            const escenas = f.resultados.length - completasF.length;
            const promedio = completasF.length ? Math.round(completasF.reduce((a, r) => a + r.puntaje, 0) / completasF.length) : null;
            const ultima = f.resultados[0]?.fecha ?? null;
            const abiertoF = abierto === f.id;
            const teoriaReciente = f.resultados.find((r) => r.teoria?.length);
            const tendencia = tendenciaDe(completasF);
            return (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => setAbierto(abiertoF ? null : f.id)}
                  aria-expanded={abiertoF}
                  className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 text-left sm:grid-cols-[auto_minmax(0,1fr)_repeat(3,5.5rem)_auto]"
                >
                  <Retrato nombre={f.nombre} tam={34} />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{f.nombre}</span>
                    <span className="block truncate text-[12px] text-niebla">{f.email}</span>
                    <span className="mt-0.5 block text-[12px] text-niebla sm:hidden">
                      {completasF.length} {completasF.length === 1 ? "audiencia" : "audiencias"}
                      {promedio !== null && ` · promedio ${promedio}`}
                      {ultima && ` · ${dia(ultima)}`}
                    </span>
                  </span>
                  <Dato etiqueta="Audiencias" valor={String(completasF.length)} extra={escenas ? `+${escenas} escenas` : undefined} />
                  <Dato
                    etiqueta="Promedio"
                    valor={promedio === null ? "—" : String(promedio)}
                    extra={
                      tendencia === null ? undefined : (
                        <span
                          className={cx("inline-flex items-center gap-1 whitespace-nowrap", tendencia > 0 ? "text-celeste" : tendencia < 0 ? "text-sello-claro" : undefined)}
                          title="Cambio entre sus dos primeras y sus dos últimas audiencias"
                        >
                          {tendencia > 0 ? <TrendingUp size={12} /> : tendencia < 0 ? <TrendingDown size={12} /> : null}
                          {tendencia === 0 ? "sin cambio" : `${tendencia > 0 ? "+" : ""}${tendencia} pts`}
                        </span>
                      )
                    }
                  />
                  <Dato etiqueta="Última" valor={ultima ? dia(ultima) : "—"} chico />
                  <ChevronDown size={16} className={cx("col-start-3 row-start-1 justify-self-end text-niebla transition-transform sm:col-start-auto sm:row-start-auto", abiertoF && "rotate-180")} />
                </button>
                {abiertoF && (
                  <div className="flex flex-col gap-3 pb-4 sm:pl-[46px]">
                    {f.resultados.length === 0 ? (
                      <p className="text-[13px] text-niebla">Todavía no practicó con las reglas del curso.</p>
                    ) : (
                      <ul className="flex flex-col gap-1.5">
                        {f.resultados.slice(0, 8).map((r) => (
                          <li key={r.id}>
                            <button
                              type="button"
                              onClick={() => setInforme({ fila: f, r })}
                              title="Ver el informe de esta audiencia"
                              className="-mx-2 flex w-[calc(100%+1rem)] items-baseline gap-2.5 rounded-md px-2 py-1 text-left text-[13px] transition-colors hover:bg-pizarra-claro"
                            >
                            <Solapa fuero={r.fuero} className="translate-y-[1px]" />
                            <span className="min-w-0 flex-1 truncate">{r.tipo === "escena" ? `${r.escenaNombre ?? "Escena"} · ${r.caratula}` : r.caratula}</span>
                            {r.teoria && r.teoria.length > 0 && (
                              <span
                                className="flex shrink-0 gap-1 self-center"
                                role="img"
                                aria-label={`Teoría del caso: ${r.teoria.map((t) => `proposición ${t.numero} ${NOMBRE_ESTADO[t.estado]}`).join(", ")}`}
                              >
                                {r.teoria.map((t) => (
                                  <Cuadro key={t.numero} t={t} />
                                ))}
                              </span>
                            )}
                            <span className="shrink-0 text-niebla">{RESULTADO[r.resultado]}</span>
                            <span className="cifra w-8 shrink-0 text-right font-bold">{r.puntaje}</span>
                            <span className="w-14 shrink-0 text-right text-niebla">{dia(r.fecha)}</span>
                            <ChevronRight size={14} className="shrink-0 self-center text-niebla" aria-hidden />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {teoriaReciente && (
                      <div className="rounded-xl border border-linea bg-tinta-hondo px-3.5 py-3">
                        <p className="text-[12px] font-semibold text-niebla">Su teoría del caso en {teoriaReciente.caratula}</p>
                        <ol className="mt-2 flex flex-col gap-1.5">
                          {teoriaReciente.teoria!.map((t) => (
                            <li key={t.numero} className="flex items-start gap-2.5 text-[13px] leading-snug">
                              <Cuadro t={t} className="mt-px" />
                              <span className="min-w-0">
                                {t.texto}{" "}
                                <span className="text-niebla">
                                  · {NOMBRE_ESTADO[t.estado]}
                                  {t.alegada ? ", alegada" : ""}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                    {onBaja && (
                      <button type="button" onClick={() => onBaja(f)} className="tactil self-start text-[12.5px] text-niebla hover:text-sello-claro">
                        Dar de baja del curso
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Bloque>
    {informe && <InformeEstudiante fila={informe.fila} r={informe.r} alCerrar={cerrarInforme} />}
    </>
  );
}

function Dato({ etiqueta, valor, extra, chico }: { etiqueta: string; valor: string; extra?: ReactNode; chico?: boolean }) {
  return (
    <span className="col-span-1 hidden flex-col sm:flex">
      <span className="text-[11px] text-niebla">{etiqueta}</span>
      <span className={cx("leading-tight", chico ? "text-[13px]" : "cifra text-[20px] font-bold")}>{valor}</span>
      {extra && <span className="text-[11px] text-niebla">{extra}</span>}
    </span>
  );
}

function dia(ms: number): string {
  return new Date(ms).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

const DIA = 86_400_000;
const promedioDe = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / Math.max(1, xs.length);

/** Cuánto cambió el puntaje: promedio de las dos últimas audiencias contra el de las dos primeras. */
function tendenciaDe(completas: ResumenSesion[]): number | null {
  if (completas.length < 3) return null;
  const orden = [...completas].sort((a, b) => a.fecha - b.fecha);
  return Math.round(promedioDe(orden.slice(-2).map((r) => r.puntaje)) - promedioDe(orden.slice(0, 2).map((r) => r.puntaje)));
}

/** Barra fina de magnitud (0 a 1), con el valor siempre escrito al lado por quien la usa. */
function Barra({ valor }: { valor: number }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-linea/60" aria-hidden>
      <span className="block h-full rounded-full bg-celeste" style={{ width: `${Math.round(Math.min(1, Math.max(0, valor)) * 100)}%` }} />
    </span>
  );
}

/** Lo que muestran las audiencias del curso, para decidir qué trabajar en la próxima clase. */
function Panorama({ filas }: { filas: FilaEstudiante[] }) {
  const [ahora] = useState(() => Date.now());
  const completas = filas.flatMap((f) => f.resultados.filter((r) => r.tipo !== "escena"));
  const practicaron = filas.filter((f) => f.resultados.length > 0).length;
  const promedio = completas.length ? Math.round(promedioDe(completas.map((r) => r.puntaje))) : null;
  const props = completas.flatMap((r) => r.teoria ?? []);
  const acreditadas = props.length ? Math.round((100 * props.filter((t) => t.estado === "acreditada").length) / props.length) : null;

  // Hábitos de las últimas tres prácticas de cada estudiante: lo que hoy se repite, no lo que ya corrigió.
  const conteo = new Map<PatronId, number>();
  for (const f of filas) for (const p of new Set(f.resultados.slice(0, 3).flatMap((r) => r.patrones ?? []))) conteo.set(p, (conteo.get(p) ?? 0) + 1);
  const errores = [...conteo].sort((a, b) => b[1] - a[1]).slice(0, 4);

  const dimensiones = DIMENSIONES_LISTA.map((d) => {
    const xs = completas.map((r) => r.dimensiones?.[d]).filter((x): x is number => typeof x === "number");
    return { d, prom: xs.length ? promedioDe(xs) : null };
  });
  const conDatos = dimensiones.filter((x): x is { d: (typeof dimensiones)[number]["d"]; prom: number } => x.prom !== null);
  const floja = conDatos.length ? conDatos.reduce((m, x) => (x.prom < m.prom ? x : m)) : null;

  const semanas = [3, 2, 1, 0].map((w) => {
    const xs = completas.filter((r) => r.fecha > ahora - (w + 1) * 7 * DIA && r.fecha <= ahora - w * 7 * DIA).map((r) => r.puntaje);
    return { w, n: xs.length, prom: xs.length ? Math.round(promedioDe(xs)) : null };
  });

  const atencion = filas.flatMap((f) => {
    if (!f.resultados.length) return [{ f, motivo: "Todavía no practicó" }];
    const dias = Math.floor((ahora - f.resultados[0].fecha) / DIA);
    if (dias >= 7) return [{ f, motivo: `Sin practicar hace ${dias} días` }];
    const ultimas = f.resultados.filter((r) => r.tipo !== "escena").slice(0, 2);
    const prom = promedioDe(ultimas.map((r) => r.puntaje));
    if (ultimas.length === 2 && prom < 45) return [{ f, motivo: `Promedio ${Math.round(prom)} en sus dos últimas audiencias` }];
    return [];
  });

  return (
    <section className="flex flex-col gap-6" aria-labelledby="panorama-curso">
      <div>
        <h2 id="panorama-curso" className="ancho text-[19px] font-bold">
          Panorama del curso
        </h2>
        <p className="mt-1 text-[13.5px] text-niebla">Lo que muestran las audiencias de los estudiantes, para decidir qué trabajar en la próxima clase.</p>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-linea/60 py-4 sm:grid-cols-4">
        <Cifra termino="Practicaron" valor={String(practicaron)} nota={`de ${filas.length} estudiantes`} />
        <Cifra termino="Audiencias completas" valor={String(completas.length)} />
        <Cifra termino="Puntaje promedio" valor={promedio === null ? "—" : String(promedio)} nota="sobre 100" />
        <Cifra termino="Proposiciones acreditadas" valor={acreditadas === null ? "—" : `${acreditadas} %`} />
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-9 md:grid-cols-2">
        <div>
          <h3 className="text-[14.5px] font-semibold">Errores frecuentes</h3>
          <p className="text-[12.5px] text-niebla">En las últimas tres prácticas de cada estudiante.</p>
          {errores.length === 0 ? (
            <p className="mt-3 text-[13.5px] text-niebla">No hay hábitos que se repitan por ahora.</p>
          ) : (
            <ul className="mt-3.5 flex flex-col gap-3.5">
              {errores.map(([p, n]) => (
                <li key={p} className="flex flex-col gap-1.5" title={`${HABITO[p]}: ${n} de ${practicaron} estudiantes`}>
                  <span className="flex items-baseline justify-between gap-3 text-[13.5px]">
                    <span>{HABITO[p]}</span>
                    <span className="shrink-0 tabular text-niebla">
                      {n} de {practicaron}
                    </span>
                  </span>
                  <Barra valor={n / Math.max(1, practicaron)} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="text-[14.5px] font-semibold">Por habilidad</h3>
          <p className="text-[12.5px] text-niebla">Promedio del evaluador en las audiencias completas, de 1 a 5.</p>
          <ul className="mt-3.5 flex flex-col gap-2.5">
            {dimensiones.map(({ d, prom }) => (
              <li key={d} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_2rem] items-center gap-3 text-[13px]" title={`${DIMENSIONES[d].nombre}: ${prom === null ? "sin datos" : prom.toFixed(1)}`}>
                <span className={cx("truncate", floja?.d === d && "font-semibold")}>{DIMENSIONES[d].nombre}</span>
                <Barra valor={prom === null ? 0 : prom / 5} />
                <span className="cifra text-right font-bold">{prom === null ? "—" : prom.toFixed(1)}</span>
              </li>
            ))}
          </ul>
          {floja && (
            <p className="mt-3 text-[12.5px] text-niebla">
              La más floja del curso: <span className="font-semibold text-papel">{DIMENSIONES[floja.d].nombre.toLowerCase()}</span>.
            </p>
          )}
        </div>

        <div>
          <h3 className="text-[14.5px] font-semibold">Evolución del puntaje</h3>
          <p className="text-[12.5px] text-niebla">Promedio de las audiencias completas de cada semana.</p>
          <ol className="mt-3.5 flex items-end gap-3 border-b border-linea pb-0">
            {semanas.map((s) => (
              <li
                key={s.w}
                className="flex flex-1 flex-col items-center gap-1.5"
                title={s.prom === null ? "Sin audiencias esa semana" : `${s.prom} de promedio en ${s.n} ${s.n === 1 ? "audiencia" : "audiencias"}`}
              >
                <span className="cifra text-[13px] font-bold">{s.prom ?? "—"}</span>
                <span className="flex h-20 w-full max-w-14 items-end" aria-hidden>
                  <span className="block w-full rounded-t-[4px] bg-celeste" style={{ height: `${s.prom ?? 0}%` }} />
                </span>
              </li>
            ))}
          </ol>
          <ol className="mt-1.5 flex gap-3 text-center text-[11.5px] text-niebla" aria-hidden>
            {semanas.map((s) => (
              <li key={s.w} className="flex-1">
                {s.w === 0 ? "Esta semana" : s.w === 1 ? "Semana pasada" : `Hace ${s.w} semanas`}
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="text-[14.5px] font-semibold">Requieren atención</h3>
          <p className="text-[12.5px] text-niebla">Sin práctica en la última semana o con puntajes bajos.</p>
          {atencion.length === 0 ? (
            <p className="mt-3 text-[13.5px] text-niebla">Todo el curso viene practicando.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2.5">
              {atencion.map(({ f, motivo }) => (
                <li key={f.id} className="flex items-center gap-3 text-[13.5px]">
                  <Retrato nombre={f.nombre} tam={28} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{f.nombre}</span>
                    <span className="block text-[12px] text-niebla">{motivo}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function Cifra({ termino, valor, nota }: { termino: string; valor: string; nota?: string }) {
  return (
    <div>
      <dt className="text-[12px] text-niebla">{termino}</dt>
      <dd className="flex items-baseline gap-1.5">
        <span className="cifra text-[26px] font-bold leading-none">{valor}</span>
        {nota && <span className="text-[11.5px] text-niebla">{nota}</span>}
      </dd>
    </div>
  );
}
