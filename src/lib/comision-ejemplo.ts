// Selector de edición: el contenido vive en src/ediciones/ar/comision-ejemplo.ts (LitigARG) y src/ediciones/sv/comision-ejemplo.ts (LitigaSV).
import * as ar from "../ediciones/ar/comision-ejemplo";
import * as sv from "../ediciones/sv/comision-ejemplo";
import { ES_SV } from "./edicion";

const ed = ES_SV ? sv : ar;

export const comisionDeEjemplo = ed.comisionDeEjemplo;
