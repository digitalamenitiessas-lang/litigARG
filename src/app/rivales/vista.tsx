"use client";

import { Brain, Check, Lock } from "lucide-react";
import { BarraProgreso, BotonLink, Chip, Encabezado, Retrato, cx } from "@/components/ui";
import { casoRecomendado, rivalesDesbloqueados } from "@/lib/adaptativo";
import { segun } from "@/lib/edicion";
import { eloEsperado } from "@/lib/gamificacion";
import { useCatalogo } from "@/lib/catedra";
import { useStore } from "@/lib/store";

export default function Rivales() {
  const elo = useStore((s) => s.elo);
  const vencidos = useStore((s) => s.vencidos);
  const historial = useStore((s) => s.historial);
  const habilidades = useStore((s) => s.habilidades);
  const perfil = useStore((s) => s.perfil)!;
  const casosIA = useStore((s) => s.casosIA);
  const cat = useCatalogo();
  const RIVALES = cat.rivalesActivos;
  const libres = rivalesDesbloqueados(vencidos, RIVALES);
  const caso = casoRecomendado(habilidades, historial, perfil.fueros, casosIA, cat.casos).caso;

  return (
    <div className="flex flex-col gap-8">
      <Encabezado
        titulo="El circuito"
        bajada={`Seis litigantes simulados, de la recién ${segun("matriculada", "autorizada")} al invicto. Cada victoria desbloquea al siguiente. Desde la tercera, la contraparte estudia tus audiencias anteriores y ataca tus hábitos.`}
        accion={
          <div className="text-right">
            <p className="text-[12px] text-niebla">Tu puntaje de litigante</p>
            <p className="cifra text-[44px] leading-none font-bold text-celeste">{elo}</p>
          </div>
        }
      />

      <ol className="flex flex-col gap-3">
        {RIVALES.map((r, i) => {
          const libre = libres.includes(r.id);
          const vencido = vencidos.includes(r.id);
          const prob = Math.round(eloEsperado(elo, r.elo) * 100);
          const enfrentamientos = historial.filter((h) => h.rivalId === r.id);
          const ganados = enfrentamientos.filter((h) => h.resultado === "victoria").length;
          return (
            <li key={r.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-stretch gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)]">
              <div className="flex flex-col items-center pt-5">
                <span
                  className={cx(
                    "grid size-9 place-items-center rounded-full border-2 cifra text-[17px] font-bold",
                    vencido ? "border-ruda bg-ruda text-tinta" : libre ? "border-celeste text-celeste" : "border-linea text-niebla",
                  )}
                  aria-hidden
                >
                  {vencido ? <Check size={16} strokeWidth={3} /> : i + 1}
                </span>
                {i < RIVALES.length - 1 && <span className={cx("mt-1 w-0.5 flex-1", vencido ? "bg-ruda/60" : "bg-linea")} aria-hidden />}
              </div>
              <article
                className={cx(
                  "flex flex-wrap items-center gap-4 rounded-xl border p-4 sm:gap-5 sm:p-5",
                  libre ? "border-linea/70 bg-pizarra/55" : "border-dashed border-linea/50 bg-transparent",
                )}
              >
                {/* En el celular el retrato grande le quita la mitad del ancho al texto: va chico, junto al nombre. */}
                <div className={cx("hidden sm:block", !libre && "opacity-40 grayscale")}>
                  <Retrato nombre={r.nombre} color={r.color} tam={64} anillo={vencido} />
                </div>
                <div className="min-w-0 flex-1 basis-full sm:basis-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cx("sm:hidden", !libre && "opacity-40 grayscale")}>
                      <Retrato nombre={r.nombre} color={r.color} tam={36} anillo={vencido} />
                    </span>
                    <p className="text-lg font-semibold">{r.nombre}</p>
                    <Chip>{r.apodo}</Chip>
                    {r.aprende && (
                      <Chip tono="sello">
                        <Brain size={11} /> Aprende de vos
                      </Chip>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-niebla">{libre ? r.estilo : `Se desbloquea al vencer a ${RIVALES[i - 1].nombre}.`}</p>
                  {libre && <p className="mt-2 text-sm italic">“{r.frase}”</p>}
                </div>
                <div className="flex w-full flex-col items-stretch gap-2 sm:w-44 sm:items-end sm:text-right">
                  <p className="cifra text-[30px] leading-none font-bold">{r.elo}</p>
                  {libre && (
                    <div className="w-full">
                      <BarraProgreso valor={prob} alto={3} color={prob >= 50 ? "var(--color-ruda)" : prob >= 30 ? "var(--color-sol)" : "var(--color-sello)"} />
                      <p className="mt-1 text-xs text-niebla">
                        Chance estimada {prob}%{enfrentamientos.length ? `, ${ganados} de ${enfrentamientos.length} ganadas` : ""}
                      </p>
                    </div>
                  )}
                  {libre ? (
                    <BotonLink href={`/sala/${caso.id}?rival=${r.id}`} variante={vencido ? "secundario" : "primario"} className="px-4 py-2">
                      {vencido ? "Revancha" : "Desafiar"}
                    </BotonLink>
                  ) : (
                    <Lock size={18} className="text-niebla" />
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
