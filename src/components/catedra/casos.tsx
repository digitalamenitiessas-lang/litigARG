"use client";

import { Sparkles, Trash2 } from "lucide-react";
import { CASOS, FUEROS } from "@/lib/casos";
import { useCatedra } from "@/lib/catedra";
import { V, mayuscula, segun } from "@/lib/edicion";
import type { Fuero } from "@/lib/types";
import { BotonLink, DIFICULTAD, Solapa, cx } from "../ui";
import { Bloque, CAMPO, Interruptor } from "./controles";

export function CasosCatedra() {
  const ajustes = useCatedra((s) => s.ajustes);
  const actualizar = useCatedra((s) => s.actualizar);
  const ocultos = new Set(ajustes?.casos.ocultos ?? []);
  const propios = ajustes?.casos.propios ?? [];
  const min = ajustes?.dificultad.casosMin ?? 1;
  const max = ajustes?.dificultad.casosMax ?? 3;
  const todos = [...CASOS, ...propios];

  return (
    <Bloque
      titulo="Casos del curso"
      bajada="Los expedientes que ven tus estudiantes. Podés sumar casos generados con IA: los revisás y los publicás en la cátedra."
      onRestablecer={() => actualizar((a) => void (a.casos.ocultos = []))}
    >
      <div>
        <BotonLink href="/casos/nuevo" variante="secundario" className="py-2">
          <Sparkles size={15} /> Generar un caso con IA
        </BotonLink>
      </div>
      {(Object.keys(FUEROS) as Fuero[]).map((fuero) => {
        const lista = todos.filter((c) => c.fuero === fuero);
        if (!lista.length) return null;
        return (
          <div key={fuero} className="flex flex-col">
            <p className="mb-1 flex items-center gap-2 text-[12.5px] text-niebla">
              <Solapa fuero={fuero} /> {mayuscula(V.fuero)} {FUEROS[fuero].nombre.toLowerCase()}
            </p>
            <ul>
              {lista.map((c) => {
                const oculto = ocultos.has(c.id);
                const fuera = c.dificultad < min || c.dificultad > max;
                const propio = propios.some((p) => p.id === c.id);
                return (
                  <li key={c.id} className="flex items-center gap-3 border-b border-linea/40 py-2.5 last:border-0">
                    <Interruptor
                      activo={!oculto}
                      onCambiar={(v) =>
                        actualizar((a) => {
                          a.casos.ocultos = v ? a.casos.ocultos.filter((x) => x !== c.id) : [...a.casos.ocultos, c.id];
                        })
                      }
                      etiqueta={`Mostrar ${c.titulo}`}
                    />
                    <div className={cx("min-w-0 flex-1", (oculto || fuera) && "opacity-55")}>
                      <p className="truncate text-[14px] font-semibold">{c.titulo}</p>
                      <p className="truncate font-maquina text-[11.5px] text-niebla">{c.caratula}</p>
                    </div>
                    <span className="hidden shrink-0 text-[12px] text-niebla sm:block">
                      {DIFICULTAD[c.dificultad]}
                      {fuera && !oculto && <span className="text-sol"> · fuera del rango</span>}
                      {propio && <span className="text-violeta-claro"> · de la cátedra</span>}
                    </span>
                    {propio && (
                      <button
                        type="button"
                        onClick={() => actualizar((a) => void (a.casos.propios = a.casos.propios.filter((x) => x.id !== c.id)))}
                        className="tactil grid size-7 shrink-0 place-items-center rounded-md text-niebla hover:bg-sello/15 hover:text-sello-claro"
                        aria-label={`Quitar ${c.titulo} de la cátedra`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </Bloque>
  );
}

export function Indicaciones() {
  const ajustes = useCatedra((s) => s.ajustes);
  const cursoId = useCatedra((s) => s.cursoDocente?.id ?? "local");
  const actualizar = useCatedra((s) => s.actualizar);
  const npc = ajustes?.indicaciones.npc ?? "";
  const evaluador = ajustes?.indicaciones.evaluador ?? "";
  return (
    <div className="flex flex-col gap-10">
      <Bloque
        titulo="Para los personajes"
        bajada="Lo leen el tribunal, la contraparte y los testigos antes de cada audiencia, y también el generador de casos. Sirven para fijar el procedimiento local o el foco de la cursada. No pueden hacer que un testigo invente hechos ni que el tribunal deje de ser imparcial."
      >
        <textarea
          // Se rearma al cambiar de curso o si el texto cambia por otra vía (otro dispositivo): no arrastra texto viejo.
          key={`${cursoId}:${npc}`}
          defaultValue={npc}
          onBlur={(e) => {
            const v = e.target.value;
            if (v !== npc) actualizar((a) => void (a.indicaciones.npc = v));
          }}
          rows={6}
          maxLength={3000}
          placeholder={segun(
            "Ejemplos:\nEn penal, aplicá el Código Procesal Penal de Tucumán (Ley 8933): las partes presentan su teoría del caso en el alegato de apertura.\nEl tribunal pide que cada parte se presente antes de alegar.",
            "Ejemplos:\nEn penal, los alegatos iniciales deben presentar la teoría del caso en no más de cinco minutos.\nEl tribunal pide que cada parte se presente antes de alegar.",
          )}
          className={cx(CAMPO, "resize-y leading-relaxed")}
          aria-label="Indicaciones para los personajes"
        />
      </Bloque>
      <Bloque
        titulo="Para la evaluación"
        bajada="Criterios que el evaluador suma a la rúbrica al corregir cada audiencia."
      >
        <textarea
          key={`${cursoId}:${evaluador}`}
          defaultValue={evaluador}
          onBlur={(e) => {
            const v = e.target.value;
            if (v !== evaluador) actualizar((a) => void (a.indicaciones.evaluador = v));
          }}
          rows={5}
          maxLength={3000}
          placeholder={"Ejemplo:\nEn esta unidad valorá especialmente que el alegato de cierre cite jurisprudencia del expediente y la conecte con la prueba producida."}
          className={cx(CAMPO, "resize-y leading-relaxed")}
          aria-label="Indicaciones para la evaluación"
        />
      </Bloque>
      <p className="text-[12px] text-niebla">Se guardan al salir del campo.</p>
    </div>
  );
}
