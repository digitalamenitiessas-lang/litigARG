"use client";

import { useEffect } from "react";
import { Boton, BotonLink } from "@/components/ui";

/** Falla inesperada al mostrar una pantalla. El progreso vive en el navegador: no se pierde por esto. */
export default function ErrorDePantalla({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="py-20 text-center">
      <p className="text-lg font-semibold">Algo falló al mostrar esta pantalla.</p>
      <p className="mx-auto mt-1 max-w-[52ch] text-niebla">El progreso sigue guardado en este navegador. Si al reintentar vuelve a fallar, el despacho lleva al resto del simulador.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Boton onClick={() => retry()}>Reintentar</Boton>
        <BotonLink href="/" variante="secundario">
          Ir al despacho
        </BotonLink>
      </div>
    </div>
  );
}
