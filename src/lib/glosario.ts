// Selector de edición: el contenido vive en src/ediciones/ar/glosario.ts (LitigARG) y src/ediciones/sv/glosario.ts (LitigaSV).
import * as ar from "../ediciones/ar/glosario";
import * as sv from "../ediciones/sv/glosario";
import { ES_SV } from "./edicion";

const ed = ES_SV ? sv : ar;

export type { Entrada, Fragmento } from "../ediciones/ar/glosario";
export const GLOSARIO = ed.GLOSARIO;
export const fragmentar = ed.fragmentar;
