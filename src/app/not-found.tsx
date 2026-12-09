import { BotonLink } from "@/components/ui";
import { NOMBRE_PRODUCTO } from "@/lib/producto";

/** Dirección que no existe (también las que no llegan a ninguna ruta). Sin esto, Next muestra su página en inglés. */
export default function NoEncontrada() {
  return (
    <div className="py-20 text-center">
      <title>{`Página no encontrada · ${NOMBRE_PRODUCTO}`}</title>
      <p className="text-lg font-semibold">Esta página no existe.</p>
      <p className="mx-auto mt-1 max-w-[52ch] text-niebla">Puede que la dirección esté mal escrita o que el enlace sea de una versión anterior del simulador.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <BotonLink href="/">Ir al despacho</BotonLink>
        <BotonLink href="/casos" variante="secundario">
          Ver los casos
        </BotonLink>
      </div>
    </div>
  );
}
