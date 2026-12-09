// Contenido de LitigaSV (El Salvador). La otra edición tiene su propio archivo en src/ediciones/ar/comision-ejemplo.ts.
/**
 * Comisión de ejemplo para la cátedra en modo local: estudiantes ficticios con audiencias verosímiles,
 * para mostrar el seguimiento del curso sin cuentas ni inscriptos reales. Siempre se rotula como ejemplo.
 */
import { CASOS } from "./casos";
import type { FilaEstudiante } from "../../lib/cuenta";
import { RIVALES } from "../../lib/npcs";
import { resumenTeoria } from "../../lib/teoria";
import type { Dimension, EstadoProposicion, Parte, PatronId, ResumenSesion } from "../../lib/types";

const DIA = 86_400_000;
const DIMS: Dimension[] = ["teoria", "directo", "contra", "objeciones", "fundamentacion", "persuasion"];
const ESCENAS = ["Alegato inicial", "Interrogatorio directo", "Contrainterrogatorio", "Alegato final"];

interface Perfil {
  nombre: string;
  usuario: string;
  /** Puntaje de la primera audiencia y cuánto mejora en cada una. */
  base: number;
  mejora: number;
  audiencias: number;
  escenas: number;
  /** Días desde su última práctica. */
  inactivo: number;
  habitos: PatronId[];
  flojas: Dimension[];
}

const PERFILES: Perfil[] = [
  { nombre: "María José Hernández", usuario: "mjhernandez", base: 52, mejora: 7, audiencias: 5, escenas: 3, inactivo: 1, habitos: ["preguntas_compuestas"], flojas: ["contra"] },
  { nombre: "Carlos Alberto Rivas", usuario: "carivas", base: 38, mejora: 5, audiencias: 4, escenas: 1, inactivo: 2, habitos: ["sugestivas_en_directo", "alegato_sin_prueba"], flojas: ["directo", "persuasion"] },
  { nombre: "Gabriela Martínez Flores", usuario: "gmartinez", base: 61, mejora: 6, audiencias: 6, escenas: 2, inactivo: 0, habitos: ["no_cita_normas"], flojas: ["fundamentacion"] },
  { nombre: "José Roberto Portillo", usuario: "jrportillo", base: 44, mejora: 1, audiencias: 3, escenas: 0, inactivo: 11, habitos: ["no_objeta", "contra_abierto"], flojas: ["objeciones", "contra"] },
  { nombre: "Andrea Guadalupe López", usuario: "aglopez", base: 49, mejora: 8, audiencias: 4, escenas: 4, inactivo: 3, habitos: ["sugestivas_en_directo", "no_objeta"], flojas: ["directo"] },
  { nombre: "Kevin Ernesto Ramírez", usuario: "keramirez", base: 35, mejora: 9, audiencias: 5, escenas: 2, inactivo: 1, habitos: ["contra_abierto", "alegato_desordenado"], flojas: ["contra", "teoria"] },
  { nombre: "Fátima Beatriz Aguilar", usuario: "fbaguilar", base: 66, mejora: 4, audiencias: 3, escenas: 1, inactivo: 5, habitos: ["objeciones_infundadas"], flojas: ["objeciones"] },
  { nombre: "Diego Alejandro Mejía", usuario: "damejia", base: 41, mejora: 3, audiencias: 2, escenas: 1, inactivo: 9, habitos: ["alegato_sin_prueba", "no_cita_normas", "sugestivas_en_directo"], flojas: ["fundamentacion", "teoria"] },
  { nombre: "Sofía Alejandra Rodríguez", usuario: "sarodriguez", base: 0, mejora: 0, audiencias: 0, escenas: 0, inactivo: 0, habitos: [], flojas: [] },
];

/** Generador pseudoaleatorio con semilla: la comisión es la misma en cada visita. */
function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const acotar = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

export function comisionDeEjemplo(ahora = Date.now()): FilaEstudiante[] {
  // Fechas al mediodía, para que no cambien de día según la hora en que se abre.
  const hoy = new Date(ahora).setHours(12, 0, 0, 0);
  return PERFILES.map((p, i) => {
    const r = azar(i * 7919 + 17);
    // Escenas intercaladas entre las audiencias, de la más vieja a la más nueva.
    const tipos: ("completa" | "escena")[] = Array.from({ length: p.audiencias }, () => "completa" as const);
    for (let e = 0; e < p.escenas; e++) tipos.splice(Math.min(tipos.length, Math.round(((e + 1) * p.audiencias) / (p.escenas + 1)) + e), 0, "escena");
    const total = tipos.length;
    const resultados: ResumenSesion[] = [];
    let elo = 950;
    let completas = 0;
    for (let k = 0; k < total; k++) {
      const esEscena = tipos[k] === "escena";
      const caso = CASOS[(i * 2 + k) % CASOS.length];
      const parte: Parte = r() < 0.5 ? "A" : "B";
      const rival = RIVALES[Math.min(RIVALES.length - 1, Math.floor(completas / 2))];
      const puntaje = Math.round(acotar(p.base + p.mejora * (esEscena ? Math.max(0, completas - 1) : completas) + (r() - 0.5) * 14, 18, 96));
      const resultado: ResumenSesion["resultado"] = puntaje >= 62 ? "victoria" : puntaje >= 48 ? "empate" : "derrota";
      const fecha = hoy - (p.inactivo + Math.round(((total - 1 - k) * 24) / Math.max(1, total))) * DIA;
      const dimensiones = Object.fromEntries(
        DIMS.map((d) => [d, Math.round(acotar(1 + (puntaje / 100) * 4 + (r() - 0.5) * 1.4 - (p.flojas.includes(d) ? 1.2 : 0), 1, 5))]),
      ) as Record<Dimension, number>;
      // Los hábitos se corrigen con la práctica: cada audiencia, menos probable que aparezcan.
      const patrones = p.habitos.filter(() => r() < 0.9 - 0.13 * completas);
      if (esEscena) {
        resultados.push({
          id: `ej-${p.usuario}-${k}`,
          casoId: caso.id,
          caratula: caso.caratula,
          fuero: caso.fuero,
          parte,
          rivalId: rival.id,
          resultado: puntaje >= 60 ? "victoria" : puntaje >= 35 ? "empate" : "derrota",
          puntaje,
          xp: 30 + Math.round(puntaje * 0.4),
          eloAntes: elo,
          eloDespues: elo,
          fecha,
          tipo: "escena",
          escenaNombre: ESCENAS[(i + k) % ESCENAS.length],
          patrones,
        });
        continue;
      }
      const pAcreditada = puntaje / 100;
      const teoria = resumenTeoria(caso, parte, []).map((t) => {
        const x = r();
        const estado: EstadoProposicion = x < pAcreditada ? "acreditada" : x < pAcreditada + 0.18 ? "fragil" : x < pAcreditada + 0.3 ? "caida" : "pendiente";
        return { ...t, estado, alegada: estado !== "pendiente" && r() < 0.85 };
      });
      const eloDespues = elo + (resultado === "victoria" ? 18 : resultado === "empate" ? 2 : -12);
      resultados.push({
        id: `ej-${p.usuario}-${k}`,
        casoId: caso.id,
        caratula: caso.caratula,
        fuero: caso.fuero,
        parte,
        rivalId: rival.id,
        resultado,
        puntaje,
        xp: 100 + Math.round(puntaje * 1.2),
        eloAntes: elo,
        eloDespues,
        fecha,
        tipo: "completa",
        teoria,
        dimensiones,
        patrones,
      });
      elo = eloDespues;
      completas++;
    }
    return {
      id: `ejemplo-${p.usuario}`,
      nombre: p.nombre,
      email: `${p.usuario}@ejemplo.edu`,
      inscripto: hoy - 30 * DIA,
      // Como llegan de la base: lo más nuevo primero.
      resultados: resultados.sort((a, b) => b.fecha - a.fecha),
    };
  });
}
