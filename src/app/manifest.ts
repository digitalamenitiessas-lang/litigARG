import type { MetadataRoute } from "next";
import { institucion } from "@/lib/institucion";
import { NOMBRE_PRODUCTO } from "@/lib/producto";
import { RUTA_BASE, ruta } from "@/lib/ruta";

/** Para instalar el simulador en el celular ("Agregar a la pantalla de inicio"), con el escudo de la institución. */
export default function manifest(): MetadataRoute.Manifest {
  const inicio = RUTA_BASE || "/";
  // Los íconos de la app salen del escudo (public/instituciones/<id>/icono-192.png, icono-512.png e icono-maskable-512.png).
  const carpeta = institucion && ruta(`/instituciones/${institucion.id}`);
  return {
    id: inicio,
    name: institucion ? `${NOMBRE_PRODUCTO} · ${institucion.sigla}` : NOMBRE_PRODUCTO,
    short_name: NOMBRE_PRODUCTO,
    description: "Simulador de litigación oral: audiencias laborales, civiles y penales contra rivales que se adaptan a cada estudiante.",
    lang: institucion?.idioma ?? "es-AR",
    start_url: inicio,
    scope: inicio,
    display: "standalone",
    background_color: institucion?.colorTema ?? "#eef1f4",
    theme_color: institucion?.colorTema ?? "#eef1f4",
    icons: carpeta
      ? [
          { src: `${carpeta}/icono-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
          { src: `${carpeta}/icono-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
          { src: `${carpeta}/icono-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
        ]
      : [],
  };
}
