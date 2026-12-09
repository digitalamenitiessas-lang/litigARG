"use client";

import Link from "next/link";
import { useState } from "react";
import { FUEROS } from "@/lib/casos";
import { fallosDelCaso } from "@/lib/catalogo";
import { useCatalogo } from "@/lib/catedra";
import { ES_SV, V, mayuscula, segun } from "@/lib/edicion";
import { fechaFallo } from "@/lib/jurisprudencia";
import { etiquetaNorma } from "@/lib/normas";
import type { Caso, Modo, Parte, Plan } from "@/lib/types";
import { cx } from "../ui";

type Pestana = "plan" | "hechos" | "prueba" | "testigos" | "normas" | "fallos" | "claves";

export function Expediente({ caso, parte, modo, testigoActivo, plan }: { caso: Caso; parte: Parte; modo: Modo; testigoActivo?: string; plan?: Plan }) {
  const tienePlan = Boolean(plan?.teoria || Object.values(plan?.preguntas ?? {}).some((x) => x.length));
  const [tab, setTab] = useState<Pestana>(tienePlan ? "plan" : "hechos");
  const f = FUEROS[caso.fuero];
  const cat = useCatalogo();
  const fallos = fallosDelCaso(cat, caso);
  const pestanas: { id: Pestana; nombre: string }[] = [
    ...(tienePlan ? [{ id: "plan" as Pestana, nombre: "Mi plan" }] : []),
    { id: "hechos", nombre: "Hechos" },
    { id: "prueba", nombre: "Prueba" },
    { id: "testigos", nombre: "Testigos" },
    { id: "normas", nombre: "Normas" },
    ...(fallos.length ? [{ id: "fallos" as Pestana, nombre: "Fallos" }] : []),
    ...(modo === "guiado" ? [{ id: "claves" as Pestana, nombre: "Claves" }] : []),
  ];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap gap-0.5 border-b border-manila/25 px-3 pt-3" role="tablist" aria-label="Expediente">
        {pestanas.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={tab === p.id}
            onClick={() => setTab(p.id)}
            className={cx(
              "whitespace-nowrap rounded-t-md px-2 py-1.5 text-xs font-medium transition-colors",
              tab === p.id ? "bg-manila-papel font-semibold text-carbon" : "text-niebla hover:bg-pizarra hover:text-papel",
            )}
          >
            {p.nombre}
          </button>
        ))}
      </div>
      <div className="barra-fina min-h-0 flex-1 overflow-y-auto p-4 text-[13.5px] leading-relaxed">
        {tab === "plan" && plan && (
          <div className="flex flex-col gap-4">
            {plan.teoria && (
              <div className="rounded-lg border border-celeste/30 bg-celeste/5 p-3">
                <p className="text-xs font-semibold text-celeste">Mi teoría del caso</p>
                <p className="mt-1">{plan.teoria}</p>
              </div>
            )}
            {caso.testigos
              .filter((t) => (plan.preguntas[t.id] ?? []).length)
              .map((t) => (
                <div key={t.id}>
                  <p className={cx("text-xs font-semibold", t.id === testigoActivo ? "text-celeste" : "text-niebla")}>
                    {t.ofrecidoPor === parte ? "Directo" : mayuscula(V.contraexamen)} · {t.nombre}
                  </p>
                  <ol className="mt-1 list-decimal pl-5">
                    {plan.preguntas[t.id].map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ol>
                </div>
              ))}
          </div>
        )}

        {tab === "hechos" && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-niebla">Tu parte</h3>
              <p className="font-semibold text-celeste-claro">{f.partes[parte]}: {caso.partes[parte].nombre}</p>
              <p className="mt-1 text-niebla">{caso.partes[parte].pretension}</p>
            </div>
            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-niebla">Hechos no controvertidos</h3>
              <ul className="flex flex-col gap-1.5">
                {caso.hechos.map((h, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-niebla">—</span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-niebla">Lo que se discute</h3>
              <ul className="flex flex-col gap-1.5">
                {caso.controvertidos.map((h, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-sol">?</span>
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "prueba" && (
          <ul className="flex flex-col gap-3">
            {caso.prueba.map((p) => (
              <li key={p.id} className="papel cosido rounded-[4px] py-3 pr-3 pl-7 font-maquina text-[12.5px] shadow-[0_8px_20px_-12px_rgb(20_33_61/0.28)]">
                <p className="font-bold">
                  {p.id} · {p.titulo}
                </p>
                <p className="mt-0.5 text-[11px] text-carbon/75">
                  Ofrecida por: {p.ofrecidaPor === "comun" ? "ambas partes" : f.partes[p.ofrecidaPor].toLowerCase()}
                </p>
                <p className="mt-1.5 text-carbon/90">{p.contenido}</p>
              </li>
            ))}
          </ul>
        )}

        {tab === "testigos" && (
          <ul className="flex flex-col gap-3">
            {caso.testigos.map((t) => {
              const propio = t.ofrecidoPor === parte;
              return (
                <li
                  key={t.id}
                  className={cx("rounded-lg border p-3", t.id === testigoActivo ? "border-manila/60 bg-manila/[0.06]" : "border-linea/70 bg-tinta-hondo/40")}
                >
                  <p className={cx("font-semibold", t.id === testigoActivo && "text-manila")}>{t.nombre}</p>
                  <p className="text-xs text-niebla">
                    {t.edad} años · {t.ocupacion} · {propio ? "tu testigo" : "testigo de la contraparte"}
                  </p>
                  <p className="mt-1.5 text-[13px] text-niebla">{t.relacion}</p>
                  {propio ? (
                    <>
                      <p className="mt-2 text-xs font-semibold text-ruda">Lo que sabe</p>
                      <ul className="mt-1 list-disc pl-4 text-[13px]">
                        {t.sabe.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="mt-2 text-[13px]">
                      <span className="text-xs font-semibold text-sol">Declaración resumida: </span>
                      {t.sabe.slice(0, 2).join(" ")}
                    </p>
                  )}
                  {t.declaracionPrevia && (
                    <p className="mt-2 font-maquina text-[12px] text-manila">Declaración previa: “{t.declaracionPrevia}”</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {tab === "normas" && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-niebla">
              Síntesis pedagógicas. Verificá el texto oficial {segun("en InfoLEG o SAIJ", "publicado por la Asamblea Legislativa")} antes de usarlo fuera de la simulación. Las reglas de las objeciones, con su fundamento, están en la{" "}
              <Link href="/guia#objeciones" target="_blank" className="text-celeste hover:underline">
                Guía del litigante
              </Link>
              .
            </p>
            {caso.normas
              .map((id) => cat.normasPorId[id])
              .filter(Boolean)
              .map((n) => (
                <div key={n.id} className="rounded-lg border border-linea/70 bg-tinta-hondo/40 p-3">
                  <p className="font-semibold text-manila">
                    {etiquetaNorma(n)} <span className="font-normal text-niebla">· {n.titulo}</span>
                  </p>
                  <p className="mt-1 text-[13px]">{n.sintesis}</p>
                  <p className="mt-1 text-[11px] text-niebla">{cat.cuerpos[n.cuerpo]?.nombre ?? n.cuerpo}</p>
                </div>
              ))}
          </div>
        )}

        {tab === "fallos" && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-niebla">
              Precedentes que podés invocar en esta audiencia. Citalos por su{" "}
              {ES_SV ? `referencia: «conforme la sentencia ${fallos[0]?.nombreCorto ?? "…"}…»` : "nombre: «conforme el fallo Vizzoti…»"}. Son síntesis: el texto completo está en la fuente
              oficial.
            </p>
            {fallos.map((x) => (
              <div key={x.id} className="rounded-lg border border-linea/70 bg-tinta-hondo/40 p-3">
                <p className="font-semibold text-manila">
                  «{x.nombreCorto}» <span className="font-normal text-niebla">· {x.tribunal}, {fechaFallo(x)}</span>
                </p>
                <p className="mt-0.5 text-[12px] italic text-niebla">{x.autos}</p>
                <p className="mt-1.5 text-[13px]">{x.sumario}</p>
                <p className={cx("mt-1.5 text-[11px]", x.verificado ? "text-ruda" : "text-niebla")}>
                  {x.verificado ? "Verificado por tu cátedra" : "Síntesis de la base, pendiente de verificación por la cátedra"}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === "claves" && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-niebla">Pistas de tu cátedra para este caso. En modo competencia no se muestran.</p>
            <p className="rounded-lg border border-celeste/30 bg-celeste/5 p-3">
              <span className="text-xs font-semibold text-celeste">Teoría del caso sugerida</span>
              <br />
              {caso.partes[parte].teoria}
            </p>
            <ul className="flex flex-col gap-2">
              {caso.partes[parte].claves.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-semibold text-sol">{i + 1}.</span>
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
