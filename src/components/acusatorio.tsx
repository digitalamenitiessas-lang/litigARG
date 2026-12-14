"use client";

import { useCatalogo } from "@/lib/catedra";
import { BotonLink } from "./ui";

// LitigARG: lección sobre el Código Procesal Penal Federal (Ley 27.063, t.o. 2019). Solo se muestra en la edición argentina.

/** Fuente del cronograma. El Ministerio de Justicia lo cambió varias veces: la guía lo dice y remite al Boletín Oficial. */
const RESOLUCION_417 = "https://servicios.infoleg.gob.ar/infolegInternet/anexos/425000-429999/429577/norma.htm";
const TEXTO_CPPF = "https://servicios.infoleg.gob.ar/infolegInternet/anexos/235000-239999/239340/texact.htm";

const CRONOGRAMA: { cuando: string; donde: string; detalle?: string }[] = [
  {
    cuando: "Ya rige",
    donde: "Diez distritos federales",
    detalle:
      "Salta, Jujuy, Chaco, Formosa, Corrientes, Misiones, Santa Fe, Mendoza, San Juan, San Luis, Neuquén, Río Negro, Chubut, Santa Cruz, La Pampa y Tierra del Fuego, más las jurisdicciones bonaerenses de Bahía Blanca, Mar del Plata y San Nicolás.",
  },
  { cuando: "21/9/2026", donde: "La Plata", detalle: "Fecha prevista por el Ministerio de Justicia." },
  { cuando: "30/11/2026", donde: "Paraná: toda la provincia de Entre Ríos", detalle: "Resolución 417/2026 del Ministerio de Justicia." },
  { cuando: "15/2/2027", donde: "Ciudad de Buenos Aires", detalle: "Fuero penal federal y penal económico. Fecha prevista." },
  { cuando: "8/3/2027", donde: "Córdoba", detalle: "Fecha prevista." },
  {
    cuando: "Sin fecha",
    donde: "Tucumán, San Martín y la justicia nacional ordinaria de la Ciudad",
    detalle: "El distrito de Tucumán incluye Catamarca y Santiago del Estero. La justicia provincial de Tucumán ya tiene su propio código acusatorio (Ley 8.933).",
  },
];

const CAMBIOS: { titulo: string; texto: string; arts: string[] }[] = [
  {
    titulo: "Investiga el fiscal, no el juez",
    texto: "La fiscalía dirige la investigación y el juez de garantías la controla. Los jueces no investigan ni impulsan la acusación.",
    arts: ["9"],
  },
  {
    titulo: "No hay expediente: hay legajos",
    texto: "Cada parte reúne su prueba; la defensa lleva su propio legajo. El tribunal de juicio solo conoce lo que se produce en la audiencia.",
    arts: ["135"],
  },
  {
    titulo: "Vale lo que se dice en la audiencia",
    texto: "Las actas de la investigación no reemplazan al testigo. Solo se leen las excepciones del código, y un documento se le puede mostrar al testigo para ayudar a su memoria.",
    arts: ["289"],
  },
  {
    titulo: "Los jueces no preguntan ni traen prueba",
    texto: "Solo piden aclaraciones cuando no entendieron lo declarado, y no incorporan prueba de oficio.",
    arts: ["297", "135"],
  },
  {
    titulo: "Primero la responsabilidad, después la pena",
    texto: "El juicio se divide en dos etapas: si hay veredicto de culpabilidad, se discute la pena en otra audiencia.",
    arts: ["283"],
  },
  {
    titulo: "La acusación pone el límite",
    texto: "No se puede condenar por hechos distintos de los acusados ni a una pena mayor que la pedida. Si los acusadores piden absolución, se absuelve.",
    arts: ["307"],
  },
];

const PASOS: { titulo: string; texto: string; arts: string[] }[] = [
  { titulo: "Apertura", texto: "Quien preside abre el juicio y le advierte al imputado la importancia de lo que va a suceder.", arts: ["294"] },
  {
    titulo: "Alegatos de apertura",
    texto: "Hablan la fiscalía y la querella, después la defensa. Cada una presenta su caso sin leer: hechos, prueba y lo que va a pedir.",
    arts: ["294", "288"],
  },
  {
    titulo: "Producción de prueba",
    texto: "Primero la de la fiscalía, después la de la querella y por último la de la defensa. Cada parte elige el orden de sus testigos.",
    arts: ["296"],
  },
  {
    titulo: "Examen y contraexamen",
    texto: "Pregunta primero quien ofreció al testigo y después la contraparte; las partes objetan. Los peritos exponen oralmente y los documentos y objetos se exhiben.",
    arts: ["297", "299", "300"],
  },
  {
    titulo: "Discusión final",
    texto: "Alegan la fiscalía, la querella y la defensa, con peticiones concretas. Hay réplica, pero la última palabra es de la defensa; al final habla el imputado.",
    arts: ["302"],
  },
  { titulo: "Veredicto y pena", texto: "El tribunal delibera y da su veredicto. Si es de culpabilidad, se fija una audiencia para discutir la pena.", arts: ["303", "283"] },
];

const REGLAS = [
  "Pregunta primero la parte que ofreció al testigo o perito.",
  "En el examen directo no se admiten preguntas sugestivas, salvo que el tribunal autorice tratar al testigo como hostil.",
  "En el contraexamen se puede confrontar al testigo con sus propios dichos o con otras versiones.",
  "Nunca se admiten preguntas engañosas, repetitivas, ambiguas o destinadas a coaccionar al testigo.",
  "Se objeta indicando el motivo. El tribunal resuelve en el acto si el exceso es manifiesto, o después de oír a la contraparte.",
  "Después del contraexamen no hay nuevo interrogatorio, salvo que surja información novedosa.",
];

/** Referencia a artículos del CPPF con la síntesis de la base normativa al pasar el cursor. */
function Arts({ arts }: { arts: string[] }) {
  const cat = useCatalogo();
  return (
    <span className="whitespace-nowrap text-[12px] font-semibold text-manila">
      {arts.length > 1 ? "arts. " : "art. "}
      {arts.map((a, i) => (
        <span key={a}>
          {i > 0 && (i === arts.length - 1 ? " y " : ", ")}
          <abbr title={cat.normasPorId[`CPPF-${a}`]?.sintesis} className="no-underline">
            {a}
          </abbr>
        </span>
      ))}{" "}
      CPPF
    </span>
  );
}

/** Lección de la guía: qué es el sistema acusatorio federal, dónde rige y cómo es el juicio. */
export function SistemaAcusatorio() {
  return (
    <section id="acusatorio" className="scroll-mt-20">
      <header className="max-w-2xl border-b border-linea/60 pb-3">
        <h2 className="text-[20px] font-semibold">Sistema acusatorio federal</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-niebla">
          El Código Procesal Penal Federal (Ley 27.063, texto ordenado 2019) reemplaza en la justicia federal al sistema mixto del Código Procesal Penal de la Nación (Ley 23.984). El fiscal
          investiga y acusa, la defensa contradice y el tribunal decide con lo que se produce en audiencias orales y públicas.
        </p>
      </header>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <div>
          <h3 className="text-[16px] font-semibold">Qué cambia</h3>
          <dl className="mt-3 flex flex-col gap-4">
            {CAMBIOS.map((c) => (
              <div key={c.titulo}>
                <dt className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
                  {c.titulo} <Arts arts={c.arts} />
                </dt>
                <dd className="mt-0.5 text-[14px] leading-relaxed text-niebla">{c.texto}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h3 className="text-[16px] font-semibold">Dónde rige</h3>
          <ol className="mt-3 flex flex-col border-l border-linea">
            {CRONOGRAMA.map((x) => (
              <li key={x.cuando + x.donde} className="relative pb-4 pl-5 last:pb-0">
                <span className="absolute top-[7px] -left-[4.5px] size-2 rounded-full bg-violeta" aria-hidden />
                <p className="text-[12px] font-semibold text-violeta-claro">{x.cuando}</p>
                <p className="text-[14px] font-semibold">{x.donde}</p>
                {x.detalle && <p className="mt-0.5 text-[13px] leading-snug text-niebla">{x.detalle}</p>}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[12px] leading-relaxed text-niebla">
            Fuente:{" "}
            <a href={RESOLUCION_417} target="_blank" rel="noreferrer" className="text-celeste underline-offset-2 hover:underline">
              Resolución 417/2026 del Ministerio de Justicia
            </a>{" "}
            (31/8/2026). El cronograma se modificó varias veces: antes de citar una fecha, conviene verificarla en el Boletín Oficial.
          </p>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-8 lg:grid-cols-2">
        <div>
          <h3 className="text-[16px] font-semibold">El juicio, paso a paso</h3>
          <ol className="mt-3 flex flex-col gap-3">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="flex gap-3">
                <span className="cifra mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-celeste/15 text-[12px] font-bold">{i + 1}</span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
                    {p.titulo} <Arts arts={p.arts} />
                  </p>
                  <p className="mt-0.5 text-[14px] leading-relaxed text-niebla">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="text-[16px] font-semibold">
            Reglas del interrogatorio <span className="text-[13px] font-normal text-niebla">(art. 297 CPPF)</span>
          </h3>
          <ul className="mt-3 flex flex-col gap-2">
            {REGLAS.map((r) => (
              <li key={r} className="rounded-lg border-l-2 border-violeta bg-violeta/[0.06] px-3 py-2 text-[14px] leading-snug">
                {r}
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-xl border border-linea/70 bg-pizarra p-4">
            <p className="text-[14px] font-semibold">Practicalo en un caso federal</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-niebla">
              «La mochila del asiento de atrás»: transporte de estupefacientes en Paraná, con una requisa discutida y un problema de cadena de custodia.
            </p>
            <BotonLink href="/sala/romero-ruta12" className="mt-3">
              Preparar el caso
            </BotonLink>
          </div>
        </div>
      </div>

      <p className="mt-6 text-[12px] text-niebla">
        Las normas son síntesis pedagógicas. El texto oficial del código está en{" "}
        <a href={TEXTO_CPPF} target="_blank" rel="noreferrer" className="text-celeste underline-offset-2 hover:underline">
          InfoLEG
        </a>
        .
      </p>
    </section>
  );
}
