// Selector de edición: el contenido vive en src/ediciones/ar/normas.ts (LitigARG) y src/ediciones/sv/normas.ts (LitigaSV).
import * as ar from "../ediciones/ar/normas";
import * as sv from "../ediciones/sv/normas";
import { ES_SV } from "./edicion";

const ed = ES_SV ? sv : ar;

export const CUERPOS = ed.CUERPOS;
export const NORMAS = ed.NORMAS;
export const NORMAS_POR_ID = ed.NORMAS_POR_ID;
export const siglaCuerpo = ed.siglaCuerpo;
export const etiquetaNorma = ed.etiquetaNorma;
export const normaIdDe = ed.normaIdDe;
