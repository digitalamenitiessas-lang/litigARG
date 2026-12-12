"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { useCatalogo, useCatedra } from "@/lib/catedra";
import { V } from "@/lib/edicion";
import { TIEMPO_ALEGATO } from "@/lib/oratoria";
import { LIMITE_PREGUNTAS, MOTIVOS, PREGUNTAS_RIVAL } from "@/lib/procedimiento";
import type { MotivoObjecion } from "@/lib/types";
import { cx } from "../ui";
import { Bloque, CAMPO, Contador, Interruptor, MarcaAjuste, mmss } from "./controles";

const BASE_EN_CONTRA = (m: MotivoObjecion) => m !== "sugestiva";

export function Tecnicas() {
  const cat = useCatalogo();
  const actualizar = useCatedra((s) => s.actualizar);
  const restablecer = useCatedra((s) => s.restablecer);
  const [editando, setEditando] = useState<MotivoObjecion | null>(null);
  const motivos = Object.values(cat.motivos);

  const fijar = (m: MotivoObjecion, cambio: Partial<{ activo: boolean; definicion: string; enDirecto: boolean; enContra: boolean }>) =>
    actualizar((a) => {
      a.tecnicas.motivos[m] = { ...a.tecnicas.motivos[m], ...cambio };
    });

  return (
    <div className="flex flex-col gap-10">
      <Bloque
        titulo="Objeciones"
        bajada="Qué motivos se pueden invocar y en qué examen. El tribunal resuelve con estas reglas, la contraparte objeta con ellas y el entrenamiento de objeciones solo pregunta por los motivos habilitados."
        onRestablecer={() => actualizar((a) => void (a.tecnicas.motivos = {}))}
      >
        <ul className="flex flex-col">
          {motivos.map((m) => {
            const ajustado =
              !m.activo || m.enDirecto !== true || m.enContra !== BASE_EN_CONTRA(m.id) || m.definicion !== MOTIVOS[m.id].definicion;
            return (
              <li key={m.id} className="border-b border-linea/40 py-3 last:border-0">
                <div className="flex items-start gap-3">
                  <Interruptor activo={m.activo} onCambiar={(v) => fijar(m.id, { activo: v })} etiqueta={`Motivo ${m.nombre}`} className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className={cx("text-[14px] font-semibold", !m.activo && "text-niebla line-through decoration-niebla/50")}>
                      {m.nombre}
                      {ajustado && <MarcaAjuste />}
                    </p>
                    {editando === m.id ? (
                      <textarea
                        autoFocus
                        defaultValue={m.definicion}
                        rows={2}
                        maxLength={500}
                        onBlur={(e) => {
                          const definicion = e.target.value.trim() || MOTIVOS[m.id].definicion;
                          if (definicion !== m.definicion) fijar(m.id, { definicion });
                          setEditando(null);
                        }}
                        className={cx(CAMPO, "mt-1.5 resize-none text-[13px]")}
                        aria-label={`Definición de ${m.nombre}`}
                      />
                    ) : (
                      <p className="mt-0.5 text-[13px] leading-snug text-niebla">
                        {m.definicion}{" "}
                        <button type="button" onClick={() => setEditando(m.id)} className="tactil inline-flex items-center gap-1 text-[12px] text-celeste hover:text-celeste-claro">
                          <Pencil size={11} /> Editar
                        </button>
                      </p>
                    )}
                  </div>
                  <div className={cx("flex shrink-0 gap-1.5", !m.activo && "pointer-events-none opacity-40")} role="group" aria-label={`Exámenes en que procede ${m.nombre}`}>
                    {(
                      [
                        ["enDirecto", "Directo"],
                        ["enContra", "Contra"],
                      ] as const
                    ).map(([k, nombre]) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={m[k]}
                        onClick={() => fijar(m.id, { [k]: !m[k] })}
                        className={cx(
                          "rounded-md border px-2 py-1 text-[11.5px] transition-colors",
                          m[k] ? "border-celeste/60 bg-celeste/10 text-papel" : "border-linea text-niebla/70 line-through",
                        )}
                      >
                        {nombre}
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Bloque>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-2">
        <Bloque
          titulo="Exámenes de testigos"
          bajada="Cuántas preguntas tiene cada parte. Menos preguntas obligan a elegir mejor."
          onRestablecer={() => actualizar((a) => void ((a.tecnicas.preguntas = { ...LIMITE_PREGUNTAS }), (a.tecnicas.preguntasRival = { ...PREGUNTAS_RIVAL })))}
        >
          <div className="flex flex-col gap-3">
            <Contador etiqueta={`Estudiante en ${V.examenDirecto}`} valor={cat.limites.preguntas.directo} base={LIMITE_PREGUNTAS.directo} min={2} max={15} onCambiar={(v) => actualizar((a) => void (a.tecnicas.preguntas.directo = v))} />
            <Contador etiqueta={`Estudiante en ${V.contraexamen}`} valor={cat.limites.preguntas.contra} base={LIMITE_PREGUNTAS.contra} min={2} max={15} onCambiar={(v) => actualizar((a) => void (a.tecnicas.preguntas.contra = v))} />
            <Contador etiqueta={`Contraparte en ${V.examenDirecto}`} valor={cat.limites.preguntasRival.directo} base={PREGUNTAS_RIVAL.directo} min={1} max={10} onCambiar={(v) => actualizar((a) => void (a.tecnicas.preguntasRival.directo = v))} />
            <Contador etiqueta={`Contraparte en ${V.contraexamen}`} valor={cat.limites.preguntasRival.contra} base={PREGUNTAS_RIVAL.contra} min={1} max={10} onCambiar={(v) => actualizar((a) => void (a.tecnicas.preguntasRival.contra = v))} />
          </div>
        </Bloque>

        <Bloque titulo="Alegatos" bajada="El tiempo que fija el tribunal. Se mide al dictar y se estima al escribir." onRestablecer={() => actualizar((a) => void (a.tecnicas.tiempoAlegato = { ...TIEMPO_ALEGATO }))}>
          <div className="flex flex-col gap-3">
            <Contador etiqueta="Alegato de apertura" valor={cat.limites.tiempoAlegato.apertura} base={TIEMPO_ALEGATO.apertura} min={30} max={600} paso={15} formato={mmss} onCambiar={(v) => actualizar((a) => void (a.tecnicas.tiempoAlegato.apertura = v))} />
            <Contador etiqueta="Alegato de cierre" valor={cat.limites.tiempoAlegato.cierre} base={TIEMPO_ALEGATO.cierre} min={30} max={900} paso={15} formato={mmss} onCambiar={(v) => actualizar((a) => void (a.tecnicas.tiempoAlegato.cierre = v))} />
          </div>
        </Bloque>
      </div>

      <p className="text-[12px] text-niebla">
        <MarcaAjuste /> Los puntos violetas marcan lo que tu cátedra cambió respecto de la base del simulador.{" "}
        <button type="button" onClick={() => restablecer("tecnicas")} className="text-celeste hover:text-celeste-claro">
          Restablecer todas las técnicas
        </button>
      </p>
    </div>
  );
}
