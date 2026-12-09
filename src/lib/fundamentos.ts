// Selector de edición: el contenido vive en src/ediciones/ar/fundamentos.ts (LitigARG) y src/ediciones/sv/fundamentos.ts (LitigaSV).
import * as ar from "../ediciones/ar/fundamentos";
import * as sv from "../ediciones/sv/fundamentos";
import { ES_SV } from "./edicion";

const ed = ES_SV ? sv : ar;

export type { Fundamento, EjemploObjecion } from "../ediciones/ar/fundamentos";
export const fundamentoObjecion = ed.fundamentoObjecion;
export const citaCorta = ed.citaCorta;
export const EJEMPLOS_OBJECION = ed.EJEMPLOS_OBJECION;
