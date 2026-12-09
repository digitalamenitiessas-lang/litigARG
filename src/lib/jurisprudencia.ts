// Selector de edición: el contenido vive en src/ediciones/ar/jurisprudencia.ts (LitigARG) y src/ediciones/sv/jurisprudencia.ts (LitigaSV).
import * as ar from "../ediciones/ar/jurisprudencia";
import * as sv from "../ediciones/sv/jurisprudencia";
import { ES_SV } from "./edicion";

const ed = ES_SV ? sv : ar;

export type { Fallo } from "../ediciones/ar/jurisprudencia";
export const FALLOS = ed.FALLOS;
export const fechaFallo = ed.fechaFallo;
export const etiquetaFallo = ed.etiquetaFallo;
