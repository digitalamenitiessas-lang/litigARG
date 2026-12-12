// Planillas del curso para el docente: un archivo CSV que abre Excel (o Google Sheets) con los resultados de la cátedra.
// Dos vistas: una fila por estudiante (para cargar notas) y una fila por audiencia (para analizar).

import { FUEROS } from "./casos";
import type { FilaEstudiante } from "./cuenta";
import { DIMENSIONES, DIMENSIONES_LISTA } from "./gamificacion";
import type { PatronId, ResumenSesion } from "./types";

type Celda = string | number | null;

const RESULTADO = { victoria: "Ganó", derrota: "Perdió", empate: "Empate" } as const;

/** Excel separa columnas según la configuración regional: con coma decimal espera punto y coma. */
function separadorLocal(): { separador: string; idioma: string } {
  const idioma = typeof navigator === "undefined" ? "es" : navigator.language || "es";
  const comaDecimal = (1.5).toLocaleString(idioma).includes(",");
  return { separador: comaDecimal ? ";" : ",", idioma };
}

const fecha = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const promedio = (xs: number[]) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null);

const completas = (f: FilaEstudiante) => f.resultados.filter((r) => r.tipo !== "escena");

/** Una fila por estudiante: audiencias, promedio, mejor puntaje, resultados y promedio por habilidad (1 a 5). */
export function planillaPorEstudiante(filas: FilaEstudiante[], idioma: string): Celda[][] {
  const decimal = (n: number | null) => (n === null ? null : n.toLocaleString(idioma, { maximumFractionDigits: 1 }));
  const encabezado = [
    "Estudiante",
    "Correo",
    "Audiencias completas",
    "Escenas",
    "Promedio (0 a 100)",
    "Mejor puntaje",
    "Ganadas",
    "Perdidas",
    "Empates",
    "Primera audiencia",
    "Última audiencia",
    ...DIMENSIONES_LISTA.map((d) => `${DIMENSIONES[d].nombre} (1 a 5)`),
  ];
  const cuerpo = [...filas]
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    .map((f) => {
      const cs = completas(f);
      const puntajes = cs.map((r) => r.puntaje);
      const fechas = f.resultados.map((r) => r.fecha);
      const prom = promedio(puntajes);
      return [
        f.nombre,
        f.email,
        cs.length,
        f.resultados.length - cs.length,
        prom === null ? null : Math.round(prom),
        puntajes.length ? Math.max(...puntajes) : null,
        cs.filter((r) => r.resultado === "victoria").length,
        cs.filter((r) => r.resultado === "derrota").length,
        cs.filter((r) => r.resultado === "empate").length,
        fechas.length ? fecha(Math.min(...fechas)) : null,
        fechas.length ? fecha(Math.max(...fechas)) : null,
        ...DIMENSIONES_LISTA.map((d) => decimal(promedio(cs.flatMap((r) => (r.dimensiones?.[d] === undefined ? [] : [r.dimensiones[d]!]))))),
      ];
    });
  return [encabezado, ...cuerpo];
}

/** Una fila por audiencia o escena, con la teoría del caso, el puntaje por habilidad y los hábitos observados. */
export function planillaPorAudiencia(filas: FilaEstudiante[], habitos: Record<PatronId, string>): Celda[][] {
  const encabezado = [
    "Estudiante",
    "Correo",
    "Fecha",
    "Caso",
    "Materia",
    "Parte",
    "Tipo",
    "Resultado",
    "Puntaje (0 a 100)",
    "Proposiciones acreditadas",
    "Proposiciones caídas",
    ...DIMENSIONES_LISTA.map((d) => `${DIMENSIONES[d].nombre} (1 a 5)`),
    "Hábitos observados",
  ];
  const cuerpo = filas
    .flatMap((f) => f.resultados.map((r): [FilaEstudiante, ResumenSesion] => [f, r]))
    .sort(([fa, a], [fb, b]) => fa.nombre.localeCompare(fb.nombre, "es") || a.fecha - b.fecha)
    .map(([f, r]) => {
      const t = r.teoria ?? [];
      return [
        f.nombre,
        f.email,
        fecha(r.fecha),
        r.caratula,
        FUEROS[r.fuero].nombre,
        FUEROS[r.fuero].partes[r.parte],
        r.tipo === "escena" ? `Escena: ${r.escenaNombre ?? "sin nombre"}` : "Audiencia completa",
        RESULTADO[r.resultado],
        r.puntaje,
        t.length ? `${t.filter((p) => p.estado === "acreditada").length} de ${t.length}` : null,
        t.length ? t.filter((p) => p.estado === "caida").length : null,
        ...DIMENSIONES_LISTA.map((d) => r.dimensiones?.[d] ?? null),
        (r.patrones ?? []).map((p) => habitos[p] ?? p).join(" | ") || null,
      ];
    });
  return [encabezado, ...cuerpo];
}

/**
 * Inyección de fórmulas (OWASP): un texto que empieza con =, +, -, @, tabulación o retorno, Excel lo toma como fórmula.
 * Nombres y carátulas los escriben los estudiantes, así que se les antepone una comilla. Un número ya formateado
 * (como "-1,5") no es fórmula y queda igual.
 */
function neutralizar(s: string): string {
  return /^[=+\-@\t\r]/.test(s) && !/^-?\d+(?:[.,]\d+)*$/.test(s) ? `'${s}` : s;
}

/** Arma el CSV (con BOM, para que Excel lea bien los acentos) y lo descarga en el navegador. */
export function descargarPlanilla(nombre: string, armar: (idioma: string) => Celda[][]) {
  const { separador, idioma } = separadorLocal();
  const celda = (c: Celda) => {
    const s = c === null ? "" : typeof c === "number" ? String(c) : neutralizar(c);
    return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const texto = armar(idioma)
    .map((fila) => fila.map(celda).join(separador))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nombre.replace(/[\\/:*?"<>|]+/g, "-").trim()} - ${fecha(Date.now())}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
