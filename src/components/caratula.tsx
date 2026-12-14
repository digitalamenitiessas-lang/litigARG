"use client";

import { Clock, Sparkles } from "lucide-react";
import Link from "next/link";
import { FUEROS } from "@/lib/casos";
import { ES_SV, segun } from "@/lib/edicion";
import { DIMENSIONES } from "@/lib/gamificacion";
import { tribunalDe } from "@/lib/procedimiento";
import type { Caso } from "@/lib/types";
import { DIFICULTAD, cx } from "./ui";

/** Número de expediente estable para cada caso (ficticio). Solo lo muestra la edición argentina. */
export function numeroExpediente(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${(h % 9000) + 1000}/2026`;
}

function Dificultad({ nivel }: { nivel: number }) {
  return (
    <span className="flex items-center gap-1.5" title={`Dificultad ${DIFICULTAD[nivel].toLowerCase()}`}>
      <span className="flex gap-[3px]" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={cx("size-[7px] rounded-full", i <= nivel ? "bg-carbon/75" : "border border-carbon/35")} />
        ))}
      </span>
      {DIFICULTAD[nivel]}
    </span>
  );
}

/** La carátula del expediente: el objeto más reconocible del foro. El color de la tapa indica el fuero o materia. */
export function Caratula({
  caso,
  compacta,
  lista,
  href,
  pila,
  className,
}: {
  caso: Caso;
  compacta?: boolean;
  /** En la grilla de casos: el título del caso manda, la carátula va chica y la dificultad y la duración quedan abajo, alineadas entre tarjetas. */
  lista?: boolean;
  href?: string;
  pila?: boolean;
  className?: string;
}) {
  if (lista) return <CaratulaLista caso={caso} href={href} className={className} />;
  const cuerpo = (
    <article
      data-fuero={caso.fuero}
      className={cx(
        "papel cosido relative overflow-hidden rounded-[6px] border-t-[6px] border-[var(--papel-caratula)] shadow-[0_22px_44px_-20px_rgb(20_33_61/0.28)]",
        compacta ? "py-4 pr-4 pl-8" : "py-6 pr-6 pl-10",
        href && "transition-transform duration-200 group-hover:-translate-y-1 group-hover:rotate-[-0.4deg]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 font-maquina text-[11px] text-carbon/70">
        {ES_SV ? (
          <p>
            Órgano Judicial
            <br />
            <span className="font-bold text-carbon/85">{tribunalDe(caso)}</span>
          </p>
        ) : (
          <p>
            {caso.jurisdiccion ? (
              <span className="font-bold text-carbon/85">{caso.jurisdiccion}</span>
            ) : (
              <>
                Poder Judicial · <span className="font-bold text-carbon/85">Fuero {FUEROS[caso.fuero].nombre.toLowerCase()}</span>
              </>
            )}
          </p>
        )}
        <p className="shrink-0">{ES_SV ? `Materia ${FUEROS[caso.fuero].nombre.toLowerCase()}` : caso.codigoProcesal === "CPPF" ? "Sistema acusatorio" : `Expte. N.º ${numeroExpediente(caso.id)}`}</p>
      </div>
      <div className="mt-2 border-t border-dashed border-carbon/25" />
      <p className={cx("font-maquina text-[11px] text-carbon/75", compacta ? "mt-2" : "mt-3")}>{segun("Autos:", "Expediente:")}</p>
      <h3 className={cx("font-maquina font-bold leading-snug text-carbon", compacta ? "text-[13px]" : "text-[16px]")}>{caso.caratula}</h3>
      {!compacta && <p className="mt-3 max-w-[62ch] text-[14.5px] leading-relaxed text-carbon/85">{caso.resumen}</p>}
      <div className={cx("flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-carbon/75", compacta ? "mt-3" : "mt-4")}>
        <span className="font-semibold text-carbon">«{caso.titulo}»</span>
        <Dificultad nivel={caso.dificultad} />
        <span className="flex items-center gap-1">
          <Clock size={12} /> {caso.duracionMin} min
        </span>
        {caso.origen === "ia" && (
          <span className="flex items-center gap-1 rounded bg-carbon/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-carbon/80">
            <Sparkles size={10} /> Generado con IA
          </span>
        )}
      </div>
      {!compacta && (
        <p className="mt-2 text-[12px] text-carbon/75">Entrena {caso.habilidades.map((h) => DIMENSIONES[h].nombre.toLowerCase()).join(", ")}</p>
      )}
    </article>
  );
  const envuelto = pila ? <div className="pila">{cuerpo}</div> : cuerpo;
  return href ? (
    <Link href={href} className="group block rounded-[6px]">
      {envuelto}
    </Link>
  ) : (
    envuelto
  );
}

function CaratulaLista({ caso, href, className }: { caso: Caso; href?: string; className?: string }) {
  const cuerpo = (
    <article
      data-fuero={caso.fuero}
      className={cx(
        "papel cosido relative flex h-full flex-col overflow-hidden rounded-[6px] border-t-[6px] border-[var(--papel-caratula)] py-4 pr-4 pl-8 shadow-[0_22px_44px_-20px_rgb(20_33_61/0.28)] sm:py-5 sm:pr-5 sm:pl-9",
        href && "transition-transform duration-200 group-hover:-translate-y-1 group-hover:rotate-[-0.4deg]",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 font-maquina text-[10.5px] text-carbon/70">
        <span className="font-bold text-carbon/85">{ES_SV ? tribunalDe(caso) : (caso.jurisdiccion ?? `Fuero ${FUEROS[caso.fuero].nombre.toLowerCase()}`)}</span>
        <span className="shrink-0">{ES_SV ? `Materia ${FUEROS[caso.fuero].nombre.toLowerCase()}` : caso.codigoProcesal === "CPPF" ? "Sistema acusatorio" : `Expte. N.º ${numeroExpediente(caso.id)}`}</span>
      </div>
      <div className="mt-2 border-t border-dashed border-carbon/25" />
      <h3 className="mt-2.5 font-maquina text-[15px] font-bold leading-snug text-carbon sm:mt-3 sm:text-[16px]">«{caso.titulo}»</h3>
      <p className="mt-1.5 line-clamp-1 font-maquina text-[11px] leading-snug text-carbon/75 sm:line-clamp-2" title={caso.caratula}>
        {caso.caratula}
      </p>
      {/* En el celular, dos líneas de resumen alcanzan para elegir: la carátula completa está al abrir el caso. */}
      <p className="mt-2 mb-3 line-clamp-2 text-[13.5px] leading-relaxed text-carbon/85 sm:mt-3 sm:mb-4 sm:line-clamp-4">{caso.resumen}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-carbon/15 pt-3 text-[12.5px] font-semibold text-carbon/80">
        <Dificultad nivel={caso.dificultad} />
        <span className="flex items-center gap-1">
          <Clock size={13} /> {caso.duracionMin} min
        </span>
        {caso.origen === "ia" && (
          <span className="flex items-center gap-1 rounded bg-carbon/10 px-1.5 py-0.5 text-[10.5px] font-semibold text-carbon/80">
            <Sparkles size={10} /> Generado con IA
          </span>
        )}
      </div>
      <p className="mt-1.5 hidden text-[11.5px] text-carbon/75 sm:line-clamp-1">Entrena {caso.habilidades.map((h) => DIMENSIONES[h].nombre.toLowerCase()).join(", ")}</p>
    </article>
  );
  return href ? (
    <Link href={href} className="group block h-full rounded-[6px]">
      {cuerpo}
    </Link>
  ) : (
    cuerpo
  );
}
