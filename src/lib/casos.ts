// Selector de edición: el contenido vive en src/ediciones/ar/casos.ts (LitigARG) y src/ediciones/sv/casos.ts (LitigaSV).
import * as ar from "../ediciones/ar/casos";
import * as sv from "../ediciones/sv/casos";
import { ES_SV } from "./edicion";

const ed = ES_SV ? sv : ar;

export const CASOS = ed.CASOS;
export const FUEROS = ed.FUEROS;
export const buscarCaso = ed.buscarCaso;
