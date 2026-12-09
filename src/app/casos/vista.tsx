"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Caratula } from "@/components/caratula";
import { BotonLink, Encabezado, Sello, Solapa, cx } from "@/components/ui";
import { FUEROS } from "@/lib/casos";
import { V } from "@/lib/edicion";
import { useCatalogo } from "@/lib/catedra";
import { useStore } from "@/lib/store";
import type { Fuero } from "@/lib/types";

export default function Casos() {
  const casosIA = useStore((s) => s.casosIA);
  const historial = useStore((s) => s.historial);
  const [filtro, setFiltro] = useState<Fuero | "todos">("todos");
  const cat = useCatalogo();
  // Los casos que habilitó la cátedra, más los que la persona generó con IA.
  const propios = new Set(cat.casos.map((c) => c.id));
  const casos = [...cat.casos, ...casosIA.filter((c) => !propios.has(c.id))].filter((c) => filtro === "todos" || c.fuero === filtro);

  const mejor = (id: string) => {
    const xs = historial.filter((h) => h.casoId === id);
    return xs.length ? Math.max(...xs.map((x) => x.puntaje)) : null;
  };

  return (
    <div className="flex flex-col gap-8">
      <Encabezado
        titulo="Casos"
        bajada="Expedientes ficticios con testigos de ficha cerrada: solo saben lo que dice su declaración. Elegí uno, tu parte y tu rival."
        accion={
          <BotonLink href="/casos/nuevo" variante="secundario">
            <Sparkles size={16} /> Crear caso con IA
          </BotonLink>
        }
      />

      <div className="flex flex-wrap gap-1.5 sm:gap-2" role="group" aria-label={`Filtrar por ${V.fuero}`}>
        {(["todos", "laboral", "civil", "penal"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            aria-pressed={filtro === f}
            className={cx(
              "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors sm:px-3.5",
              filtro === f ? "border-celeste/70 bg-celeste/10 font-semibold text-papel" : "border-linea text-niebla hover:border-niebla/50 hover:text-papel",
            )}
          >
            {f !== "todos" && <Solapa fuero={f} />}
            {f === "todos" ? "Todos" : FUEROS[f].nombre}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-6 sm:gap-y-8 md:grid-cols-2 xl:grid-cols-3">
        {casos.map((c) => {
          const m = mejor(c.id);
          return (
            <div key={c.id} className="relative h-full">
              <Caratula caso={c} href={`/sala/${c.id}`} lista />
              {m !== null && (
                <span className="pointer-events-none absolute -top-3 right-5" data-fuero={c.fuero}>
                  <Sello tono="tinta" rotar={-7} className="papel text-[11px] shadow-[0_4px_10px_-4px_rgb(20_33_61/0.28)]">
                    Litigado {m}/100
                  </Sello>
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
