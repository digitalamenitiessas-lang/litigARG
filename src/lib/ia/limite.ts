/**
 * Solo servidor. Protege el crédito de la IA: un tope de gasto por día para todo el sitio y un cupo de llamadas por
 * persona (por dirección IP) en una ventana de diez minutos. Vive en la memoria del proceso: en la VPS corre uno solo,
 * y un reinicio vuelve los contadores a cero, lo que solo puede dejar gastar de más un día.
 */

export type Tarea = "turno" | "alegato" | "evaluar" | "caso" | "plan" | "experto" | "pista" | "litigia";

/** Llamadas por persona cada diez minutos. Una audiencia completa usa entre 30 y 60 turnos en media hora. */
const CUPO: Record<Tarea, number> = { turno: 80, alegato: 10, evaluar: 6, caso: 4, plan: 8, experto: 6, pista: 15, litigia: 30 };
const VENTANA_MS = 10 * 60_000;

/** US$ por día para todo el sitio; 0 = sin tope. Vacío o inválido: 2. */
const TOPE_DIARIO = ((v) => (v && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 2))(process.env.IA_TOPE_DIARIO_USD?.trim());

const llamadas = new Map<string, number[]>();
let gasto = { dia: "", usd: 0 };

const hoy = () => new Date().toLocaleDateString("en-CA");

export function registrarGasto(usd: number) {
  if (!Number.isFinite(usd) || usd <= 0) return;
  if (gasto.dia !== hoy()) gasto = { dia: hoy(), usd: 0 };
  gasto.usd += usd;
}

export function gastoAgotado(): boolean {
  return TOPE_DIARIO > 0 && gasto.dia === hoy() && gasto.usd >= TOPE_DIARIO;
}

/** Caddy reemplaza X-Forwarded-For con la dirección real de quien se conecta; sin proxy (desarrollo), todo es "local". */
function quien(request: Request): string {
  const reenviada = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return reenviada || request.headers.get("x-real-ip") || "local";
}

/** Cuenta la llamada si hay cupo. Si no, dice por qué, para seguir con el motor demo o responder 429. */
export function cupoIA(request: Request, tarea: Tarea): { ok: true } | { ok: false; motivo: string } {
  if (gastoAgotado()) return { ok: false, motivo: "Se alcanzó el tope diario de uso de la IA." };
  const ahora = Date.now();
  const clave = `${quien(request)}|${tarea}`;
  const recientes = (llamadas.get(clave) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= CUPO[tarea]) {
    llamadas.set(clave, recientes);
    return { ok: false, motivo: "Usaste mucho la IA en pocos minutos. Esperá un rato y volvé a probar." };
  }
  recientes.push(ahora);
  llamadas.set(clave, recientes);
  // Limpieza ocasional para que el mapa no crezca sin fin.
  if (llamadas.size > 5000)
    for (const [k, v] of llamadas) if (!v.some((t) => ahora - t < VENTANA_MS)) llamadas.delete(k);
  return { ok: true };
}
