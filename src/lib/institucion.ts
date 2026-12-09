// Edición institucional: la misma app con el membrete, los colores y la letra de una universidad.
// Se elige con NEXT_PUBLIC_INSTITUCION (por ejemplo "uees"). Sin esa variable, LitigARG queda con su identidad propia y LitigaSV,
// que es la demostración para la UEES, lleva igual la edición UEES.
// Los colores viven en globals.css, bajo [data-institucion="…"]; acá van el nombre, el logo y los datos del documento.

import { segun } from "./edicion";
import { ruta } from "./ruta";

export type Institucion = {
  id: string;
  nombre: string;
  sigla: string;
  /** Emblema sin texto, para espacios chicos (barra lateral, cabecera, carga). */
  emblema: string;
  /** Logo completo con el nombre, para la portada. */
  logo: string;
  /** Ícono cuadrado para la pestaña y el acceso directo. */
  icono: string;
  /** Color de la barra del navegador en el celular: el fondo de la app. */
  colorTema: string;
  /** Idioma del documento, para lectores de pantalla y separación en sílabas. */
  idioma: string;
};

const INSTITUCIONES: Record<string, Institucion> = {
  uees: {
    id: "uees",
    nombre: "Universidad Evangélica de El Salvador",
    sigla: "UEES",
    emblema: ruta("/instituciones/uees/emblema.png"),
    logo: ruta("/instituciones/uees/logo.png"),
    icono: ruta("/instituciones/uees/icono.png"),
    colorTema: "#eef1f7",
    idioma: "es-SV",
  },
};

export const institucion: Institucion | null = INSTITUCIONES[process.env.NEXT_PUBLIC_INSTITUCION?.trim().toLowerCase() || segun("", "uees")] ?? null;
