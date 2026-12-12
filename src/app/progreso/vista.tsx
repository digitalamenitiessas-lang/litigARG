"use client";

import { Award, ChevronRight, Eye } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Radar } from "@/components/radar";
import { BarraProgreso, Boton, Encabezado, Panel, Solapa, cx } from "@/components/ui";
import { patronesActivos } from "@/lib/adaptativo";
import { FUEROS } from "@/lib/casos";
import { DIMENSIONES, DIMENSIONES_LISTA, LOGROS, PATRONES, nivelDe, rangoDe } from "@/lib/gamificacion";
import { useStore } from "@/lib/store";

export default function Progreso() {
  const st = useStore();
  const [confirmar, setConfirmar] = useState(false);
  const n = nivelDe(st.xp);
  const activos = patronesActivos(st.patrones, 1);
  // Las escenas son práctica: las cifras y la curva siguen solo las audiencias completas, como en la cátedra.
  const completas = st.historial.filter((h) => h.tipo !== "escena");
  const victorias = completas.filter((h) => h.resultado === "victoria").length;
  const promedio = completas.length ? Math.round(completas.reduce((a, h) => a + h.puntaje, 0) / completas.length) : null;
  const serie = [...completas].reverse();
  const elos = serie.map((h) => h.eloDespues);
  const minE = Math.min(st.elo, ...elos, ...(serie[0] ? [serie[0].eloAntes] : [])) - 40;
  const maxE = Math.max(st.elo, ...elos, ...(serie[0] ? [serie[0].eloAntes] : [])) + 40;
  const puntos = serie.length ? [serie[0].eloAntes, ...elos] : [];

  return (
    <div className="flex flex-col gap-8">
      <Encabezado
        titulo="Progreso"
        bajada={`${st.perfil?.nombre}, ${rangoDe(n.nivel).toLowerCase()} de nivel ${n.nivel}.`}
        accion={
          <dl className="flex gap-6 sm:gap-8">
            {(
              [
                ["Audiencias", completas.length, "text-papel"],
                ["Favorables", victorias, "text-ruda"],
                ["Promedio", promedio ?? "–", "text-papel"],
                ["Puntaje", st.elo, "text-celeste"],
              ] as const
            ).map(([k, v, c]) => (
              <div key={k}>
                <dt className="text-[12px] text-niebla">{k}</dt>
                <dd className={cx("cifra text-[36px] leading-none font-bold", c)}>{v}</dd>
              </div>
            ))}
          </dl>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-10 lg:grid-cols-[1fr_1.2fr]">
        <Panel plano titulo="Perfil de litigante">
          <div className="flex justify-center">
            <Radar habilidades={st.habilidades} tam={300} />
          </div>
        </Panel>
        <Panel plano titulo="Dimensiones">
          <ul className="flex flex-col gap-4">
            {DIMENSIONES_LISTA.map((d) => (
              <li key={d}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{DIMENSIONES[d].nombre}</span>
                  <span className="text-niebla">
                    <span className="text-xs">{st.habilidades[d].n} {st.habilidades[d].n === 1 ? "observación" : "observaciones"} </span>
                    <span className="cifra ml-1.5 text-[18px] font-bold text-papel">{st.habilidades[d].valor}</span>
                  </span>
                </div>
                <BarraProgreso valor={st.habilidades[d].valor} className="mt-1.5" />
                <p className="mt-1 text-xs text-niebla">{DIMENSIONES[d].descripcion}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-10 lg:grid-cols-2">
        <Panel plano titulo="Evolución del puntaje">
          {puntos.length >= 2 ? (
            <svg viewBox="0 0 400 140" className="w-full" role="img" aria-label="Evolución del puntaje de litigante">
              <defs>
                <linearGradient id="area-puntaje" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="var(--color-celeste)" stopOpacity="0.28" />
                  <stop offset="1" stopColor="var(--color-celeste)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map((y) => (
                <line key={y} x1="0" x2="400" y1={y * 140} y2={y * 140} stroke="var(--color-linea)" strokeWidth="0.6" />
              ))}
              <polygon
                fill="url(#area-puntaje)"
                points={`5,140 ${puntos.map((v, i) => `${(i / (puntos.length - 1)) * 390 + 5},${135 - ((v - minE) / (maxE - minE)) * 130}`).join(" ")} 395,140`}
              />
              <polyline
                fill="none"
                stroke="var(--color-celeste)"
                strokeWidth="2"
                strokeLinejoin="round"
                points={puntos.map((v, i) => `${(i / (puntos.length - 1)) * 390 + 5},${135 - ((v - minE) / (maxE - minE)) * 130}`).join(" ")}
              />
              {puntos.map((v, i) => (
                <circle key={i} cx={(i / (puntos.length - 1)) * 390 + 5} cy={135 - ((v - minE) / (maxE - minE)) * 130} r="3" fill="var(--color-celeste)" />
              ))}
            </svg>
          ) : (
            <p className="text-sm text-niebla">Después de tu primera audiencia completa vas a ver cómo evoluciona tu puntaje.</p>
          )}
          {serie.length === 1 && (
            <p className="mt-2 text-[13px] text-niebla">
              Por ahora la línea une tu puntaje inicial con el de tu única audiencia. La tendencia aparece desde la segunda.
            </p>
          )}
          {st.historial.length > 0 && (
            <ul className="mt-4 flex flex-col divide-y divide-linea/60 text-sm">
              {st.historial.slice(0, 8).map((h) => {
                const escena = h.tipo === "escena";
                const delta = h.eloDespues - h.eloAntes;
                return (
                  <li key={h.id}>
                    <Link href={`/informe/${h.id}`} className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2 transition-colors hover:bg-pizarra-claro">
                      <span className="flex min-w-0 items-center gap-2">
                        <Solapa fuero={h.fuero} />
                        <span className="truncate" title={FUEROS[h.fuero].nombre}>
                          {escena ? `Escena: ${h.escenaNombre ?? ""}. ` : ""}
                          {h.caratula.split(" s/")[0]}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-[12.5px] text-niebla">{new Date(h.fecha).toLocaleDateString("es", { day: "numeric", month: "short" })}</span>
                        <span title={escena ? "Desempeño de la escena: las escenas no mueven el puntaje" : "Cambio en el puntaje de litigante"} className={cx("cifra w-10 text-right text-[15px] font-semibold", escena ? "text-niebla" : delta >= 0 ? "text-ruda" : "text-sello-claro")}>
                          {escena ? h.puntaje : `${delta >= 0 ? "+" : ""}${delta}`}
                        </span>
                        <ChevronRight size={14} className="text-niebla" aria-hidden />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel plano titulo="Expediente de inteligencia rival">
          <p className="mb-4 text-sm text-niebla">Lo que los rivales que aprenden saben de tu forma de litigar. Cada hábito baja si dejás de repetirlo.</p>
          {activos.length ? (
            <ul className="flex flex-col gap-4">
              {activos.map((p) => (
                <li key={p} className="flex gap-3">
                  <Eye size={16} className="mt-0.5 shrink-0 text-sello" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{PATRONES[p].texto}</p>
                    <p className="mt-0.5 text-xs text-niebla">{PATRONES[p].consejo}</p>
                    <BarraProgreso valor={(st.patrones[p] ?? 0) * 10} color="var(--color-sello)" alto={3} className="mt-1.5" />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">Sin hábitos registrados por ahora.</p>
          )}
        </Panel>
      </div>

      <Panel plano titulo="Logros" accion={<span className="text-xs tabular text-niebla">{st.logros.length} de {LOGROS.length}</span>}>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LOGROS.map((l) => {
            const ok = st.logros.includes(l.id);
            return (
              <li key={l.id} className={cx("flex items-center gap-3 rounded-xl border p-3", ok ? "border-violeta/35 bg-violeta/[0.06]" : "border-dashed border-linea/60")}>
                <span
                  className={cx(
                    "grid size-11 shrink-0 -rotate-6 place-items-center rounded-full border-[3px] border-double",
                    ok ? "border-violeta text-violeta" : "border-linea text-linea",
                  )}
                  aria-hidden
                >
                  <Award size={18} />
                </span>
                <div className="min-w-0">
                  <p className={cx("text-sm font-semibold", ok ? "text-violeta-claro" : "text-niebla")}>{l.nombre}</p>
                  <p className="text-xs text-niebla">{l.descripcion}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel plano titulo="Preferencias">
        <div className="flex flex-col gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={st.ajustes.modo === "guiado"} onChange={(e) => st.setAjustes({ modo: e.target.checked ? "guiado" : "competencia" })} className="accent-[var(--color-celeste)]" />
            Modo guiado por defecto (mentor, claves del caso, más tiempo para objetar)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={st.ajustes.voz} onChange={(e) => st.setAjustes({ voz: e.target.checked })} className="accent-[var(--color-celeste)]" />
            Escuchar a los personajes en voz alta
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={st.ajustes.forzarDemo} onChange={(e) => st.setAjustes({ forzarDemo: e.target.checked })} className="accent-[var(--color-celeste)]" />
            Usar el motor de demostración sin IA
          </label>
        </div>
        <div className="mt-6 border-t border-linea/60 pt-4">
          {confirmar ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>Se borran tu perfil, progreso y casos generados en este navegador. No se puede deshacer.</span>
              <Boton variante="peligro" onClick={() => st.reiniciar()}>
                Borrar todo
              </Boton>
              <Boton variante="fantasma" onClick={() => setConfirmar(false)}>
                Cancelar
              </Boton>
            </div>
          ) : (
            <Boton variante="fantasma" onClick={() => setConfirmar(true)} className="px-0 text-sello hover:bg-transparent">
              Reiniciar mi progreso
            </Boton>
          )}
        </div>
      </Panel>
    </div>
  );
}
