"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { SistemaAcusatorio } from "@/components/acusatorio";
import { Encabezado, Solapa, cx } from "@/components/ui";
import { FUEROS } from "@/lib/casos";
import { motivoProcede } from "@/lib/catalogo";
import { useCatalogo } from "@/lib/catedra";
import { ES_SV, V, segun } from "@/lib/edicion";
import { EJEMPLOS_OBJECION, fundamentoObjecion } from "@/lib/fundamentos";
import { DIMENSIONES, DIMENSIONES_LISTA } from "@/lib/gamificacion";
import { GLOSARIO } from "@/lib/glosario";
import { etiquetaNorma } from "@/lib/normas";
import { MOTIVOS_LISTA } from "@/lib/procedimiento";
import { NIVELES } from "@/lib/rubrica";
import { useStore } from "@/lib/store";
import type { CodigoProcesalPenal, Fuero } from "@/lib/types";

const SECCIONES = [
  { id: "objeciones", nombre: "Objeciones" },
  ...(ES_SV ? [] : [{ id: "acusatorio", nombre: "Sistema acusatorio" }]),
  { id: "rubrica", nombre: "Cómo se evalúa" },
  { id: "glosario", nombre: "Glosario" },
];

const CODIGOS: { id: CodigoProcesalPenal; nombre: string }[] = [
  { id: "CPPTuc", nombre: "CPP Tucumán" },
  { id: "CPPF", nombre: "CPP Federal" },
];

/** Material de consulta del estudiante: las reglas del interrogatorio con su fundamento, la rúbrica y el glosario. */
export default function Guia() {
  const cat = useCatalogo();
  const fueroPerfil = useStore((s) => s.perfil?.fueros[0]);
  const [fuero, setFuero] = useState<Fuero>(fueroPerfil ?? "penal");
  const [codigo, setCodigo] = useState<CodigoProcesalPenal>("CPPTuc");
  const federal = !ES_SV && fuero === "penal" && codigo === "CPPF";
  const [busqueda, setBusqueda] = useState("");

  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const terminos = [...GLOSARIO]
    .sort((a, b) => a.termino.localeCompare(b.termino, "es"))
    .filter((e) => !busqueda.trim() || norm(`${e.termino} ${e.definicion}`).includes(norm(busqueda.trim())));

  return (
    <div className="flex flex-col gap-10">
      <Encabezado
        titulo="Guía del litigante"
        bajada="Las reglas del interrogatorio con su fundamento legal, qué mide cada nivel de la rúbrica y los términos que se usan en la sala."
      />

      <nav aria-label="Secciones de la guía" className="sin-barra sticky top-0 z-10 -mx-2 -my-4 flex gap-1 overflow-x-auto border-b border-linea/60 bg-tinta/90 px-2 py-2 backdrop-blur print:hidden">
        {SECCIONES.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-md px-3 py-1.5 text-[13px] text-niebla hover:bg-pizarra-claro hover:text-papel">
            {s.nombre}
          </a>
        ))}
      </nav>

      <section id="objeciones" className="scroll-mt-20">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-linea/60 pb-3">
          <div className="max-w-2xl">
            <h2 className="text-[20px] font-semibold">Objeciones</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-niebla">
              Se objeta antes de que el testigo responda y con un motivo concreto; si no se objeta a tiempo, se pierde la oportunidad. El tribunal resuelve en el acto y, si admite la objeción,
              pide reformular la pregunta.
              {ES_SV
                ? " Contra lo resuelto procede revocatoria."
                : federal
                  ? " En el juicio penal federal, la objeción se plantea indicando el motivo y el tribunal resuelve en el acto o después de oír a la contraparte (art. 297 CPPF)."
                  : fuero === "penal" && " En el juicio penal de Tucumán, la objeción se plantea indicando el motivo y contra lo resuelto procede reposición (arts. 285 y 273 CPP Tucumán)."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Fundamento según la materia">
            {(["penal", "civil", "laboral"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFuero(f)}
                aria-pressed={fuero === f}
                className={cx(
                  "flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-sm transition-colors",
                  fuero === f ? "border-celeste/70 bg-celeste/10 font-semibold text-papel" : "border-linea text-niebla hover:border-niebla/50 hover:text-papel",
                )}
              >
                <Solapa fuero={f} />
                {FUEROS[f].nombre}
              </button>
            ))}
            {!ES_SV && fuero === "penal" && (
              <div className="flex w-full justify-end gap-1 sm:w-auto" role="group" aria-label="Código procesal penal">
                {CODIGOS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCodigo(c.id)}
                    aria-pressed={codigo === c.id}
                    className={cx(
                      "rounded-md px-2.5 py-1 text-[12.5px] transition-colors",
                      codigo === c.id ? "bg-violeta/15 font-semibold text-papel" : "text-niebla hover:text-papel",
                    )}
                  >
                    {c.nombre}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
          {MOTIVOS_LISTA.map((m) => {
            const motivo = cat.motivos[m];
            const ej = EJEMPLOS_OBJECION[m];
            const f = fundamentoObjecion(fuero, m, cat.normasPorId, codigo);
            const enContra = motivoProcede(cat, m, "contra");
            const enDirecto = motivoProcede(cat, m, "directo");
            return (
              <article key={m} id={m} className="scroll-mt-20 rounded-xl border border-linea/70 bg-pizarra p-5 target:border-celeste/70">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[16px] font-semibold">{motivo.nombre}</h3>
                  <p className="text-[12px] text-niebla">
                    {!motivo.activo
                      ? "No se usa en este curso"
                      : enDirecto && enContra
                        ? segun("Procede en el examen directo y en el contraexamen", "Procede en el directo y en el contrainterrogatorio")
                        : enDirecto
                          ? `Procede solo en el ${V.examenDirecto}`
                          : `Procede solo en el ${V.contraexamen}`}
                  </p>
                </div>
                <p className="mt-1.5 text-[14px] leading-relaxed">{motivo.definicion}</p>

                <dl className="mt-4 flex flex-col gap-2 text-[14px]">
                  <div className="rounded-lg border-l-2 border-sello bg-sello/[0.06] px-3 py-2">
                    <dt className="text-[11.5px] font-semibold text-sello-claro">Objetable {ej.examen === "directo" ? segun("en el examen directo", "en el directo") : `en el ${V.contraexamen}`}</dt>
                    <dd className="mt-0.5">«{ej.objetable}»</dd>
                  </div>
                  <div className="rounded-lg border-l-2 border-ruda bg-ruda/[0.06] px-3 py-2">
                    <dt className="text-[11.5px] font-semibold text-ruda-tinta">Mejor así</dt>
                    <dd className="mt-0.5">«{ej.mejor}»</dd>
                  </div>
                </dl>
                <p className="mt-2 text-[13px] text-niebla">{ej.porque}</p>

                <div className="mt-4 border-t border-linea/60 pt-3">
                  <p className="text-[12px] font-semibold text-violeta-claro">
                    Fundamento en materia {FUEROS[fuero].nombre.toLowerCase()}
                    {federal && " federal"}
                  </p>
                  {f.normas.map((n) => (
                    <p key={n.id} className="mt-1.5 text-[13px] leading-snug">
                      <span className="font-semibold text-manila">{etiquetaNorma(n)}</span> <span className="text-niebla">· {n.titulo}.</span> {n.sintesis}
                    </p>
                  ))}
                  {f.nota && <p className="mt-1.5 text-[12.5px] text-niebla">{f.nota}</p>}
                </div>
              </article>
            );
          })}
        </div>
        {ES_SV ? (
          <p className="mt-4 text-[12px] text-niebla">Las normas son síntesis pedagógicas. Antes de citarlas fuera del simulador, conviene verificar el texto oficial publicado por la Asamblea Legislativa.</p>
        ) : (
          <p className="mt-4 text-[12px] text-niebla">
            Las normas son síntesis pedagógicas. Antes de citarlas fuera del simulador, conviene verificar el texto en{" "}
            {federal ? (
              <>
                <a
                  href="https://servicios.infoleg.gob.ar/infolegInternet/anexos/235000-239999/239340/texact.htm"
                  target="_blank"
                  rel="noreferrer"
                  className="text-celeste underline-offset-2 hover:underline"
                >
                  InfoLEG
                </a>
                . En lo penal federal, la guía sigue el Código Procesal Penal Federal (Ley 27.063, t.o. 2019).
              </>
            ) : fuero === "penal" ? (
              <>
                el{" "}
                <a href="https://www.justucuman.gov.ar/leyes-decretos" target="_blank" rel="noreferrer" className="text-celeste underline-offset-2 hover:underline">
                  sitio del Poder Judicial de Tucumán
                </a>
                . En lo penal, la guía sigue el Código Procesal Penal de Tucumán (Ley 8.933).
              </>
            ) : (
              "InfoLEG o SAIJ."
            )}
          </p>
        )}
      </section>

      {!ES_SV && <SistemaAcusatorio />}

      <section id="rubrica" className="scroll-mt-20">
        <header className="max-w-2xl border-b border-linea/60 pb-3">
          <h2 className="text-[20px] font-semibold">Cómo se evalúa</h2>
          <p className="mt-1 text-[14px] leading-relaxed text-niebla">
            Cada audiencia se puntúa de 1 a 5 en seis dimensiones. El informe muestra el nivel alcanzado, una cita del acta que lo justifica y qué hace falta para el nivel siguiente.
          </p>
        </header>
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-7 lg:grid-cols-2">
          {DIMENSIONES_LISTA.map((d) => (
            <div key={d}>
              <h3 className="text-[16px] font-semibold">{DIMENSIONES[d].nombre}</h3>
              <p className="mt-0.5 text-[13.5px] text-niebla">{DIMENSIONES[d].descripcion}</p>
              <ol className="mt-3 flex flex-col gap-1.5">
                {NIVELES[d].map((texto, i) => (
                  <li key={i} className="flex gap-3 text-[13.5px] leading-snug">
                    <span
                      className="cifra mt-px grid size-6 shrink-0 place-items-center rounded-md text-[12px] font-bold"
                      style={{ background: `color-mix(in oklab, var(--color-celeste) ${10 + i * 14}%, transparent)` }}
                    >
                      {i + 1}
                    </span>
                    <span>{texto}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section id="glosario" className="scroll-mt-20">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-linea/60 pb-3">
          <div className="max-w-2xl">
            <h2 className="text-[20px] font-semibold">Glosario</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-niebla">Los mismos términos aparecen subrayados en la sala y en el informe: al pasar el cursor o tocarlos, se ve la definición.</p>
          </div>
          <label className="flex w-full items-center gap-2 rounded-lg border border-linea bg-pizarra px-3 py-2 sm:w-72">
            <Search size={15} className="text-niebla" aria-hidden />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar un término"
              aria-label="Buscar en el glosario"
              className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-niebla"
            />
          </label>
        </header>
        {terminos.length ? (
          <dl className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-4 md:grid-cols-2">
            {terminos.map((e) => (
              <div key={e.termino}>
                <dt className="font-semibold first-letter:uppercase">{e.termino}</dt>
                <dd className="mt-0.5 text-[14px] leading-relaxed text-niebla">{e.definicion}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-5 text-[14px] text-niebla">Ningún término coincide con «{busqueda}».</p>
        )}
      </section>
    </div>
  );
}
