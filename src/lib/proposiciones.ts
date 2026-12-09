// Selector de edición: el contenido vive en src/ediciones/ar/proposiciones.ts (LitigARG) y src/ediciones/sv/proposiciones.ts (LitigaSV).
import * as ar from "../ediciones/ar/proposiciones";
import * as sv from "../ediciones/sv/proposiciones";
import { ES_SV } from "./edicion";

const ed = ES_SV ? sv : ar;

export const PROPOSICIONES = ed.PROPOSICIONES;
