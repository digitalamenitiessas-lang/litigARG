// Selector de edición: el contenido vive en src/ediciones/ar/fundamentos.ts (LitigARG) y src/ediciones/sv/fundamentos.ts (LitigaSV).
import * as ar from "../ediciones/ar/fundamentos";
import * as sv from "../ediciones/sv/fundamentos";
import { ES_SV } from "./edicion";
import type { CodigoProcesalPenal, Fuero, MotivoObjecion, Norma } from "./types";

const ed = ES_SV ? sv : ar;

export type { Fundamento, EjemploObjecion } from "../ediciones/ar/fundamentos";
/** Normas que fundan la objeción. El código procesal penal del caso solo cuenta en LitigARG (Tucumán o federal). */
export function fundamentoObjecion(
  fuero: Fuero,
  motivo: MotivoObjecion,
  normasPorId?: Record<string, Norma>,
  codigo?: CodigoProcesalPenal,
): ar.Fundamento {
  return ES_SV ? sv.fundamentoObjecion(fuero, motivo, normasPorId) : ar.fundamentoObjecion(fuero, motivo, normasPorId, codigo);
}
export const citaCorta = ed.citaCorta;
export const EJEMPLOS_OBJECION = ed.EJEMPLOS_OBJECION;
