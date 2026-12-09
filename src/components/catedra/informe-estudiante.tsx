"use client";

import { Printer, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Logo, Membrete } from "@/components/shell";
import { Boton, Solapa, cx } from "@/components/ui";
import { FUEROS } from "@/lib/casos";
import type { FilaEstudiante } from "@/lib/cuenta";
import { DIMENSIONES, DIMENSIONES_LISTA, PATRONES } from "@/lib/gamificacion";
import { institucion } from "@/lib/institucion";
import { rivalPorId } from "@/lib/npcs";
import { NOMBRE_ESTADO } from "@/lib/teoria";
import type { EstadoProposicion, PatronId, ResumenSesion } from "@/lib/types";

export const RESULTADO = { victoria: "Ganó", derrota: "Perdió", empate: "Empate" } as const;

/** Cada hábito dicho para el docente (los textos de PATRONES le hablan al estudiante). */
export const HABITO: Record<PatronId, string> = {
  sugestivas_en_directo: "Preguntas sugestivas en el interrogatorio directo",
  no_objeta: "Deja pasar preguntas indebidas sin objetar",
  objeciones_infundadas: "Objeciones sin fundamento",
  contra_abierto: "Preguntas abiertas en el contrainterrogatorio",
  preguntas_compuestas: "Preguntas compuestas",
  alegato_sin_prueba: "Alegatos que no se apoyan en la prueba",
  no_cita_normas: "Pedidos sin fundar en normas",
  citas_imprecisas: "Citas de normas imprecisas",
  alegato_desordenado: "Alegatos sin estructura clara",
  pierde_control_testigo: "Pierde el control del testigo hostil",
};

const CUADRO: Record<EstadoProposicion, string> = {
  acreditada: "bg-celeste text-white",
  fragil: "bg-fragil text-fragil-texto",
  caida: "bg-sello text-white",
  pendiente: "border border-dashed border-pendiente text-niebla",
};

/** Una proposición de la teoría del caso en miniatura: su número, con el color de su estado final. */
export function Cuadro({ t, className }: { t: NonNullable<ResumenSesion["teoria"]>[number]; className?: string }) {
  return (
    <span
      title={`${t.numero}. ${t.texto} (${NOMBRE_ESTADO[t.estado]})`}
      className={cx("grid size-[18px] shrink-0 place-items-center rounded-[4px] font-maquina text-[10.5px] font-bold", CUADRO[t.estado], className)}
    >
      {t.numero}
    </span>
  );
}

const fecha = (ms: number) => new Date(ms).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });

/**
 * El informe de una audiencia de un estudiante, como lo ve el docente: lo que llega a la cátedra
 * (resultado, rúbrica, teoría del caso y hábitos). El acta completa queda en el dispositivo del estudiante.
 */
export function InformeEstudiante({ fila, r, alCerrar }: { fila: FilaEstudiante; r: ResumenSesion; alCerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [alCerrar]);

  // Al imprimir sale solo el informe: el resto de la página se oculta mientras dura la impresión.
  const imprimir = () => {
    const resto = [...document.body.children].filter((el) => el.id !== "informe-estudiante");
    resto.forEach((el) => el.classList.add("print:hidden"));
    window.addEventListener("afterprint", () => resto.forEach((el) => el.classList.remove("print:hidden")), { once: true });
    window.print();
  };

  const f = FUEROS[r.fuero];
  const escena = r.tipo === "escena";
  const dims = DIMENSIONES_LISTA.filter((d) => r.dimensiones?.[d] !== undefined);
  const acreditadas = r.teoria?.filter((t) => t.estado === "acreditada").length ?? 0;

  return createPortal(
    <div id="informe-estudiante" className="fixed inset-0 z-50 print:static">
      <button type="button" aria-label="Cerrar el informe" onClick={alCerrar} className="absolute inset-0 cursor-default bg-noche/35 print:hidden" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={`Informe de ${fila.nombre}`}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col border-l border-linea bg-tinta-hondo shadow-2xl outline-none print:static print:max-w-none print:border-0 print:bg-white print:shadow-none"
      >
        <div className="flex items-center justify-between gap-3 border-b border-linea px-5 py-3 print:hidden">
          <p className="min-w-0 truncate text-[15px] font-bold">Informe de {fila.nombre}</p>
          <div className="flex shrink-0 items-center gap-1">
            <Boton variante="secundario" onClick={imprimir} className="px-3 py-1.5 text-[13px]">
              <Printer size={15} /> Imprimir
            </Boton>
            <button type="button" onClick={alCerrar} aria-label="Cerrar" className="tactil rounded-md p-1.5 text-niebla hover:text-papel">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="barra-fina min-h-0 flex-1 overflow-y-auto px-5 py-5 print:overflow-visible print:p-0">
          <div className="hidden items-end justify-between gap-6 border-b border-linea pb-4 print:flex">
            {institucion ? <Membrete /> : <Logo />}
            <p className="text-right text-[12px] leading-snug text-niebla">
              Informe de audiencia simulada
              <br />
              <span className="font-semibold text-papel">{fila.nombre}</span>
              <br />
              {fecha(r.fecha)}
            </p>
          </div>

          <header className="print:mt-5">
            <p className="flex items-center gap-2 text-[12.5px] text-niebla">
              <Solapa fuero={r.fuero} />
              {escena ? `Escena: ${r.escenaNombre ?? ""}` : f.audiencia}. {fecha(r.fecha)}
            </p>
            <h2 className="mt-2 text-[16px] leading-snug font-bold">{r.caratula}</h2>
            <p className="mt-1.5 text-[13.5px] text-niebla">
              Litigó como {f.partes[r.parte].toLowerCase()} contra {rivalPorId(r.rivalId).nombre}.
            </p>
            <dl className="mt-4 flex gap-8">
              <div>
                <dt className="text-[12px] text-niebla">Resultado</dt>
                <dd className={cx("text-[20px] font-bold", r.resultado === "victoria" ? "text-ruda" : r.resultado === "derrota" ? "text-sello" : "text-sol")}>
                  {RESULTADO[r.resultado]}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-niebla">Desempeño</dt>
                <dd className="cifra text-[20px] font-bold">
                  {r.puntaje}
                  <span className="text-[13px] font-medium text-niebla">/100</span>
                </dd>
              </div>
              {!escena && (
                <div>
                  <dt className="text-[12px] text-niebla">Puntaje de litigante</dt>
                  <dd className="cifra text-[20px] font-bold">
                    {r.eloDespues - r.eloAntes > 0 ? "+" : ""}
                    {r.eloDespues - r.eloAntes}
                    <span className="ml-1 text-[13px] font-medium text-niebla">{r.eloDespues}</span>
                  </dd>
                </div>
              )}
            </dl>
          </header>

          <section className="mt-7">
            <h3 className="border-b border-linea/70 pb-2 text-[14px] font-semibold">Rúbrica</h3>
            {dims.length ? (
              <ul className="mt-3 flex flex-col gap-2.5">
                {dims.map((d) => {
                  const v = r.dimensiones![d]!;
                  return (
                    <li key={d} className="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_2.5rem] items-center gap-3 text-[13.5px]">
                      <span className="truncate">{DIMENSIONES[d].nombre}</span>
                      <span className="flex gap-1" aria-hidden>
                        {[1, 2, 3, 4, 5].map((k) => (
                          <span key={k} className={cx("h-1.5 flex-1 rounded-full", k <= v ? (v >= 4 ? "bg-ruda" : v >= 3 ? "bg-celeste" : v >= 2 ? "bg-sol" : "bg-sello") : "bg-linea")} />
                        ))}
                      </span>
                      <span className="cifra text-right font-bold">
                        {v}
                        <span className="text-[11px] font-normal text-niebla">/5</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-[13px] text-niebla">Esta audiencia es anterior al registro por dimensión.</p>
            )}
          </section>

          {r.teoria && r.teoria.length > 0 && (
            <section className="mt-7">
              <h3 className="border-b border-linea/70 pb-2 text-[14px] font-semibold">Teoría del caso</h3>
              <p className="mt-3 text-[13.5px]">
                {acreditadas} de {r.teoria.length} proposiciones quedaron acreditadas.
              </p>
              <ol className="mt-2.5 flex flex-col gap-2">
                {r.teoria.map((t) => (
                  <li key={t.numero} className="flex items-start gap-2.5 text-[13.5px] leading-snug">
                    <Cuadro t={t} className="mt-px" />
                    <span className="min-w-0">
                      {t.texto} <span className="text-niebla">({NOMBRE_ESTADO[t.estado]}{t.alegada ? ", alegada" : ", no alegada"})</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="mt-7">
            <h3 className="border-b border-linea/70 pb-2 text-[14px] font-semibold">Hábitos observados</h3>
            {r.patrones?.length ? (
              <ul className="mt-3 flex flex-col gap-3">
                {r.patrones.map((p) => (
                  <li key={p} className="text-[13.5px] leading-snug">
                    <p className="font-semibold">{HABITO[p]}</p>
                    <p className="mt-0.5 text-niebla">Sugerencia para trabajar: {PATRONES[p].consejo}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[13px] text-niebla">{r.patrones ? "Ninguno en esta audiencia." : "Esta audiencia es anterior al registro de hábitos."}</p>
            )}
          </section>

          <p className="mt-8 border-t border-linea/70 pt-3 text-[12px] leading-relaxed text-niebla">
            El acta completa de la audiencia, con cada pregunta y su valoración, queda en el dispositivo del estudiante, que puede imprimir su propio informe.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
