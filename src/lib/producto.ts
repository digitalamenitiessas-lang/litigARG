// Nombre del producto y país de cada edición (ver edicion.ts). Cambiarlo acá lo cambia en toda la app.
// "raiz" va en el color del texto y "sufijo" en el color de acento.
import { segun } from "./edicion";

export const PRODUCTO = segun({ raiz: "Litig", sufijo: "ARG" }, { raiz: "Litiga", sufijo: "SV" });

export const NOMBRE_PRODUCTO = `${PRODUCTO.raiz}${PRODUCTO.sufijo}`;

/** País y derecho que simula la edición. */
export const JURISDICCION = segun(
  { pais: "Argentina", gentilicio: "argentino", derecho: "derecho argentino" },
  { pais: "El Salvador", gentilicio: "salvadoreño", derecho: "derecho salvadoreño" },
);
