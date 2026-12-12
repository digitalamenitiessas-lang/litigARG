import { connection } from "next/server";
import { NOMBRE_MODELO, PROVEEDOR, iaDisponible } from "@/lib/ia/cliente";
import { gastoAgotado } from "@/lib/ia/limite";

export async function GET() {
  await connection();
  // Con el tope diario de gasto alcanzado, la app sigue con el motor demo hasta el día siguiente.
  const ia = iaDisponible() && !gastoAgotado();
  return Response.json({ ia, modelo: ia ? NOMBRE_MODELO : null, proveedor: ia ? PROVEEDOR : null });
}
