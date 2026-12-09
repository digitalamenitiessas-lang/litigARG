// Edición que se compila. Un solo código para dos países:
//   "ar": LitigARG, derecho argentino, en la raíz del dominio.
//   "sv": LitigaSV, derecho salvadoreño, bajo /sv (demostración para la UEES).
// Se fija al compilar con NEXT_PUBLIC_EDICION; sin valor, Argentina. El contenido de cada país (casos, normas,
// proposiciones, jurisprudencia, fundamentos, glosario, comisión de ejemplo) vive en src/ediciones/<edición>/.
export type Edicion = "ar" | "sv";

export const EDICION: Edicion = process.env.NEXT_PUBLIC_EDICION === "sv" ? "sv" : "ar";
export const ES_SV = EDICION === "sv";

/** Devuelve el valor de la edición compilada: segun("contraexamen", "contrainterrogatorio"). */
export function segun<T>(ar: T, sv: T): T {
  return ES_SV ? sv : ar;
}

/** Primera letra en mayúscula, para empezar una oración con un término de V. */
export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Términos procesales que cambian de un país a otro, en minúscula. Para un caso suelto, usar segun(). */
export const V = {
  examenDirecto: segun("examen directo", "interrogatorio directo"),
  contraexamen: segun("contraexamen", "contrainterrogatorio"),
  /** Verbo en tercera persona: "la contraparte contraexamina a tu testigo". */
  contraexamina: segun("contraexamina", "contrainterroga"),
  contraexaminar: segun("contraexaminar", "contrainterrogar"),
  fuero: segun("fuero", "materia"),
  fueros: segun("fueros", "materias"),
  /** Parte que demanda en laboral y civil. */
  actora: segun("actora", "demandante"),
} as const;
