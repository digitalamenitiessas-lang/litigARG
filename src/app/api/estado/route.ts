import { connection } from "next/server";
import { MODELO, iaDisponible } from "@/lib/ia/cliente";

export async function GET() {
  await connection();
  return Response.json({ ia: iaDisponible(), modelo: iaDisponible() ? MODELO : null });
}
