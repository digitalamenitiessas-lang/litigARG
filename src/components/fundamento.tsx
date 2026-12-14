"use client";

import { ChevronDown, Scale } from "lucide-react";
import { useCatalogo } from "@/lib/catedra";
import { ES_SV } from "@/lib/edicion";
import { citaCorta, fundamentoObjecion } from "@/lib/fundamentos";
import { etiquetaNorma } from "@/lib/normas";
import type { CodigoProcesalPenal, Fuero, MotivoObjecion } from "@/lib/types";
import { cx } from "./ui";

/** «Fundamento: art. 209 CPP», desplegable con la síntesis de cada artículo. Va debajo de la resolución de una objeción. */
export function FundamentoObjecion({
  fuero,
  motivo,
  codigo,
  className,
}: {
  fuero: Fuero;
  motivo: MotivoObjecion;
  codigo?: CodigoProcesalPenal;
  className?: string;
}) {
  const cat = useCatalogo();
  const f = fundamentoObjecion(fuero, motivo, cat.normasPorId, codigo);
  if (!f.normas.length) return null;
  return (
    <details className={cx("group text-[12px] text-niebla", className)}>
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded hover:text-papel [&::-webkit-details-marker]:hidden">
        <Scale size={12} className="text-violeta-claro" aria-hidden />
        Fundamento: {citaCorta(f.normas)}
        <ChevronDown size={12} className="transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-1.5 flex flex-col gap-1.5 rounded-lg border border-linea/70 bg-tinta-hondo/40 p-2.5 text-[12.5px] leading-snug text-papel">
        {f.normas.map((n) => (
          <p key={n.id}>
            <span className="font-semibold text-manila">{etiquetaNorma(n)}.</span> {n.sintesis}
          </p>
        ))}
        {f.nota && <p className="text-niebla">{f.nota}</p>}
        <p className="text-[11px] text-niebla">
          {ES_SV
            ? "Síntesis pedagógica: el texto oficial es el publicado por la Asamblea Legislativa."
            : fuero === "penal" && codigo === "CPPF"
              ? "Síntesis pedagógica del Código Procesal Penal Federal (Ley 27.063, t.o. 2019): el texto oficial está en InfoLEG."
              : fuero === "penal"
              ? "Síntesis pedagógica del Código Procesal Penal de Tucumán (Ley 8.933): el texto está en el sitio del Poder Judicial de Tucumán."
              : "Síntesis pedagógica: el texto oficial está en InfoLEG o SAIJ."}
        </p>
      </div>
    </details>
  );
}
