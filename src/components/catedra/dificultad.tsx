"use client";

import { useCatalogo, useCatedra } from "@/lib/catedra";
import { JUECES, RIVALES } from "@/lib/npcs";
import { DIFICULTAD, Retrato, cx } from "../ui";
import { Bloque, Deslizador, Interruptor, MarcaAjuste, Segmentos } from "./controles";

export function Dificultad() {
  const cat = useCatalogo();
  const ajustes = useCatedra((s) => s.ajustes);
  const actualizar = useCatedra((s) => s.actualizar);
  const activos = new Set(cat.rivalesActivos.map((r) => r.id));
  const juecesActivos = new Set(cat.juecesActivos.map((j) => j.id));
  const min = ajustes?.dificultad.casosMin ?? 1;
  const max = ajustes?.dificultad.casosMax ?? 3;

  return (
    <div className="flex flex-col gap-10">
      <Bloque
        titulo="Contrapartes"
        bajada="Cada rival tiene su estilo; acá regulás cuánto se equivoca y cuánto objeta. El simulador sigue eligiendo solo el rival adecuado para cada estudiante, dentro de los que dejes disponibles."
        onRestablecer={() => actualizar((a) => void (a.dificultad.rivales = {}))}
      >
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 md:grid-cols-2">
          {cat.rivales.map((r) => {
            const base = RIVALES.find((x) => x.id === r.id)!;
            const on = activos.has(r.id);
            const fijar = (cambio: Partial<{ activo: boolean; errores: number; objeta: number; aprende: boolean }>) =>
              actualizar((a) => {
                a.dificultad.rivales[r.id] = { ...a.dificultad.rivales[r.id], ...cambio };
              });
            return (
              <li key={r.id} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Retrato nombre={r.nombre} color={r.color} tam={36} />
                  <div className="min-w-0 flex-1">
                    <p className={cx("truncate text-[14px] font-semibold", !on && "text-niebla")}>{r.nombre}</p>
                    <p className="truncate text-[12px] text-niebla">
                      {r.apodo} · <span className="cifra text-[13px]">{r.elo}</span>
                    </p>
                  </div>
                  <Interruptor activo={on} onCambiar={(v) => fijar({ activo: v })} etiqueta={`${r.nombre} disponible`} />
                </div>
                <div className={cx("flex flex-col gap-3 pl-12", !on && "pointer-events-none opacity-40")}>
                  <Deslizador etiqueta="Comete errores de técnica" valor={r.errores} base={base.errores} onCambiar={(v) => fijar({ errores: v })} />
                  <Deslizador etiqueta="Objeta las preguntas dudosas" valor={r.objeta} base={base.objeta} onCambiar={(v) => fijar({ objeta: v })} />
                  <label className="flex items-center justify-between gap-3 text-[12.5px] text-niebla">
                    <span>
                      Aprende de las audiencias anteriores de cada estudiante
                      {r.aprende !== base.aprende && <MarcaAjuste />}
                    </span>
                    <Interruptor activo={r.aprende} onCambiar={(v) => fijar({ aprende: v })} etiqueta={`${r.nombre} aprende`} />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      </Bloque>

      <Bloque
        titulo="Tribunal"
        bajada="El rigor mide cuánto exige el juez con las reglas de litigación: con más rigor, corta antes las digresiones y es más estricto al resolver."
        onRestablecer={() => actualizar((a) => void (a.dificultad.jueces = {}))}
      >
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-3">
          {cat.jueces.map((j) => {
            const base = JUECES.find((x) => x.id === j.id)!;
            const on = juecesActivos.has(j.id);
            return (
              <li key={j.id} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className={cx("truncate text-[14px] font-semibold", on ? "text-violeta-claro" : "text-niebla")}>{j.nombre}</p>
                    <p className="text-[12px] text-niebla">{j.perfil}</p>
                  </div>
                  <Interruptor
                    activo={on}
                    onCambiar={(v) => actualizar((a) => void (a.dificultad.jueces[j.id] = { ...a.dificultad.jueces[j.id], activo: v }))}
                    etiqueta={`${j.nombre} disponible`}
                  />
                </div>
                <div className={cx(!on && "pointer-events-none opacity-40")}>
                  <Deslizador
                    etiqueta="Rigor"
                    valor={j.rigor}
                    base={base.rigor}
                    onCambiar={(v) => actualizar((a) => void (a.dificultad.jueces[j.id] = { ...a.dificultad.jueces[j.id], rigor: v }))}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </Bloque>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-2">
        <Bloque titulo="Casos" bajada="Qué dificultades ven tus estudiantes. El simulador recomienda dentro de este rango.">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <p className="text-[12.5px] text-niebla">Desde</p>
              <Segmentos
                etiqueta="Dificultad mínima"
                valor={min}
                onCambiar={(v) => actualizar((a) => void ((a.dificultad.casosMin = v), (a.dificultad.casosMax = Math.max(v, a.dificultad.casosMax) as 1 | 2 | 3)))}
                opciones={([1, 2, 3] as const).map((d) => ({ id: d, nombre: DIFICULTAD[d] }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-[12.5px] text-niebla">Hasta</p>
              <Segmentos
                etiqueta="Dificultad máxima"
                valor={max}
                onCambiar={(v) => actualizar((a) => void ((a.dificultad.casosMax = v), (a.dificultad.casosMin = Math.min(v, a.dificultad.casosMin) as 1 | 2 | 3)))}
                opciones={([1, 2, 3] as const).map((d) => ({ id: d, nombre: DIFICULTAD[d] }))}
              />
            </div>
          </div>
        </Bloque>

        <Bloque titulo="Modo competencia" bajada="Sin mentor ni claves, y con cinco segundos para objetar. Podés reservarlo para más adelante en la cursada.">
          <label className="flex items-center justify-between gap-3 text-[13.5px]">
            Permitir el modo competencia
            <Interruptor activo={cat.competencia} onCambiar={(v) => actualizar((a) => void (a.dificultad.competencia = v))} etiqueta="Permitir el modo competencia" />
          </label>
        </Bloque>
      </div>

      <Bloque titulo="Evaluación" bajada="El criterio con que el evaluador puntúa la rúbrica al terminar cada audiencia.">
        <Segmentos
          etiqueta="Criterio de evaluación"
          valor={cat.exigencia}
          onCambiar={(v) => actualizar((a) => void (a.dificultad.exigencia = v))}
          opciones={[
            { id: "formativa", nombre: "Formativa", detalle: "Reconoce los avances y plantea las mejoras como próximos pasos." },
            { id: "estandar", nombre: "Estándar", detalle: "La rúbrica tal como está definida." },
            { id: "exigente", nombre: "Exigente", detalle: "Reserva el puntaje máximo para un nivel profesional." },
          ]}
        />
      </Bloque>
    </div>
  );
}
