"use client";

import { Lightbulb, Settings2, Speech, Volume2, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { cx } from "../ui";

interface Opcion {
  id: string;
  nombre: string;
  detalle: string;
  activo: boolean;
  alternar: () => void;
  Icono: LucideIcon;
}

/** Lo que se toca poco en la sala (mentor, voces, efectos), junto en un menú y con su nombre a la vista. */
export function MenuAjustes({ guiado }: { guiado: boolean }) {
  const ajustes = useStore((s) => s.ajustes);
  const setAjustes = useStore((s) => s.setAjustes);
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAbierto(false);
    };
    // En el documento, antes que el Escape de la sala (que cierra los cajones).
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setAbierto(false);
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  const opciones: Opcion[] = [
    ...(guiado
      ? [
          {
            id: "mentor",
            nombre: "Mentor en vivo",
            detalle: "Notas y pistas mientras litigás",
            activo: !ajustes.mentorSilencioso,
            alternar: () => setAjustes({ mentorSilencioso: !ajustes.mentorSilencioso }),
            Icono: Lightbulb,
          },
        ]
      : []),
    { id: "voz", nombre: "Voces", detalle: "Los personajes hablan en voz alta", activo: ajustes.voz, alternar: () => setAjustes({ voz: !ajustes.voz }), Icono: Speech },
    { id: "sonido", nombre: "Efectos de sonido", detalle: "Martillo, objeciones y avisos", activo: ajustes.sonido, alternar: () => setAjustes({ sonido: !ajustes.sonido }), Icono: Volume2 },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        aria-label="Ajustes de la sala"
        title="Ajustes de la sala"
        className={cx("flex items-center gap-1.5 rounded-lg p-2 text-[13px] hover:bg-pizarra-claro hover:text-papel", abierto ? "bg-pizarra-claro text-papel" : "text-niebla")}
      >
        <Settings2 size={18} />
        <span className="hidden 2xl:inline">Ajustes</span>
      </button>
      {abierto && (
        <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-xl border border-linea bg-tinta-hondo p-1.5 shadow-2xl">
          {opciones.map(({ id, nombre, detalle, activo, alternar, Icono }) => (
            <button
              key={id}
              type="button"
              role="switch"
              aria-checked={activo}
              aria-label={nombre}
              onClick={alternar}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-pizarra-claro"
            >
              <Icono size={17} className={cx("shrink-0", activo ? "text-celeste" : "text-niebla")} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold">{nombre}</span>
                <span className="block text-[12px] text-niebla">{detalle}</span>
              </span>
              <span aria-hidden className={cx("relative h-5 w-9 shrink-0 rounded-full transition-colors", activo ? "bg-celeste" : "bg-linea")}>
                <span className={cx("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", activo ? "left-[18px]" : "left-0.5")} />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
