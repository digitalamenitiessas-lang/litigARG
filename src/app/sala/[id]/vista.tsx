"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Audiencia } from "@/components/sala/audiencia";
import { Preparacion } from "@/components/sala/preparacion";
import { BotonLink } from "@/components/ui";
import { casoDe } from "@/lib/catalogo";
import { useCatalogo } from "@/lib/catedra";
import { useStore } from "@/lib/store";

export default function Sala() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <SalaCliente />
    </Suspense>
  );
}

function SalaCliente() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const sesionId = params.get("sesion");
  const casosIA = useStore((s) => s.casosIA);
  const sesion = useStore((s) => (sesionId ? s.sesiones[sesionId] : undefined));
  const cat = useCatalogo();
  const caso = casoDe(cat, id, casosIA);

  if (!caso) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-lg font-semibold">No encontramos ese expediente.</p>
          <p className="mt-1 text-niebla">Puede que haya sido un caso generado en otro navegador.</p>
          <BotonLink href="/casos" className="mt-5">
            Ver casos disponibles
          </BotonLink>
        </div>
      </div>
    );
  }

  if (sesion?.finalizada) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-lg font-semibold">Esta audiencia ya terminó.</p>
          <div className="mt-5 flex justify-center gap-3">
            <BotonLink href={`/informe/${sesion.id}`}>Ver informe</BotonLink>
            <Link href={`/sala/${caso.id}`} className="rounded-lg px-4 py-2.5 text-sm text-niebla hover:text-papel">
              Litigarla de nuevo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (sesion) return <Audiencia key={sesion.id} caso={caso} sesionId={sesion.id} />;
  const escena = params.get("escena");
  return <Preparacion caso={caso} rivalSugerido={params.get("rival")} escenaSugerida={escena !== null && /^\d+$/.test(escena) ? Number(escena) : null} />;
}
