import { iaDisponible, streamTexto } from "@/lib/ia/cliente";
import { demoAlegatoRival } from "@/lib/ia/demo";
import { AlegatoStreamRequestSchema } from "@/lib/ia/esquemas";
import { juezConCatedra, rivalConCatedra } from "@/lib/catalogo";
import { bloqueActa, bloqueExpediente, instruccionAlegatoRivalTexto, sistemaNpc } from "@/lib/ia/prompts";
import { juezPorId, rivalPorId } from "@/lib/npcs";
import type { PatronId } from "@/lib/types";

export const maxDuration = 120;

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Alegato de la contraparte transmitido en vivo (text/plain). Con IA, el texto
 * llega a medida que Claude lo genera; sin IA, se transmite el del motor demo.
 * Cabeceras: X-Motor (ia | demo) y X-Efecto (cambio en la convicción a favor de la persona).
 */
export async function POST(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ error: "Cuerpo de la solicitud inválido." }, { status: 400 });
  }
  const parsed = AlegatoStreamRequestSchema.safeParse(cuerpo);
  if (!parsed.success || parsed.data.paso.kind !== "alegato") {
    return Response.json({ error: "Solicitud con formato inválido." }, { status: 400 });
  }
  const req = parsed.data;
  const paso = req.paso as Extract<typeof req.paso, { kind: "alegato" }>;
  const rival = rivalConCatedra(rivalPorId(req.rivalId), req.catedra);
  const efecto = -(5 + rival.nivel * 2);
  const encoder = new TextEncoder();

  // Con IA: se espera el primer fragmento antes de responder, para informar el motor correcto.
  let iterador: AsyncGenerator<string> | null = null;
  let primero: string | null = null;
  if (iaDisponible() && !req.forzarDemo) {
    try {
      iterador = streamTexto({
        sistema: sistemaNpc(req.catedra),
        contexto: bloqueExpediente(req.caso, req.parteUsuario, rival, juezConCatedra(juezPorId(req.juezId), req.catedra), req.patrones as PatronId[], req.catedra),
        instruccion: `Acta de la audiencia hasta ahora:\n${bloqueActa(req.caso, req.acta)}\n\n${instruccionAlegatoRivalTexto(req.caso, paso, rival)}`,
        esfuerzo: "medium",
      });
      const r = await iterador.next();
      primero = r.done ? null : r.value;
      if (primero === null) iterador = null;
    } catch {
      iterador = null;
    }
  }

  const motor = iterador ? "ia" : "demo";
  const cuerpoStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (iterador && primero !== null) {
          controller.enqueue(encoder.encode(primero));
          try {
            for await (const trozo of iterador) controller.enqueue(encoder.encode(trozo));
          } catch {
            // Si se corta a mitad de camino, se cierra con lo ya transmitido.
          }
        } else {
          const texto = demoAlegatoRival({ ...req, accion: "alegato_rival" }).texto;
          for (const parte of texto.split(/(\s+)/)) {
            controller.enqueue(encoder.encode(parte));
            if (parte.trim()) await esperar(22);
          }
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(cuerpoStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Motor": motor,
      "X-Efecto": String(efecto),
    },
  });
}
