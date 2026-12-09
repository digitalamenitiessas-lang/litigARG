"use client";

import { ArrowLeft, Check, Landmark, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Caratula } from "@/components/caratula";
import { Boton, BotonLink, Cargando, DIFICULTAD, Encabezado, cx } from "@/components/ui";
import { FUEROS } from "@/lib/casos";
import { useCatalogo, useCatedra } from "@/lib/catedra";
import { V, mayuscula, segun } from "@/lib/edicion";
import { useStore } from "@/lib/store";
import type { Caso, Fuero } from "@/lib/types";
import { ruta } from "@/lib/ruta";

const EJEMPLOS: Record<Fuero, string> = {
  laboral: "Una empleada de comercio despedida días después de comunicar su embarazo.",
  civil: segun("Un ciclista atropellado por un colectivo en una bicisenda mal señalizada.", "Un ciclista atropellado por un bus en una ciclovía mal señalizada."),
  penal: "Un hurto en un supermercado donde la cámara no muestra con claridad al autor.",
};

export default function NuevoCaso() {
  const agregar = useStore((s) => s.agregarCasoIA);
  const docente = useStore((s) => s.perfil?.nivel === "docente");
  const cat = useCatalogo();
  const actualizarCatedra = useCatedra((s) => s.actualizar);
  const publicado = Boolean(cat.ajustes?.casos.propios.some((c) => c.id === caso?.id));
  const [fuero, setFuero] = useState<Fuero>("laboral");
  const [tema, setTema] = useState("");
  const [dificultad, setDificultad] = useState<1 | 2 | 3>(2);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [caso, setCaso] = useState<Caso | null>(null);
  const [ia, setIa] = useState<boolean | null>(null);

  useEffect(() => {
    fetch(ruta("/api/estado"))
      .then((r) => r.json())
      .then((d) => setIa(Boolean(d.ia)))
      .catch(() => setIa(false));
  }, []);

  const generar = async () => {
    setCargando(true);
    setError(null);
    setCaso(null);
    try {
      const res = await fetch(ruta("/api/caso"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fuero,
          tema: tema.trim() || undefined,
          dificultad,
          // Normas que la cátedra sumó para este fuero e indicaciones para los personajes.
          normasCatedra: (cat.ajustes?.normativa.agregadas ?? []).filter((n) => n.fueros.includes(fuero)).map(({ id, cuerpo, articulo, titulo, sintesis }) => ({ id, cuerpo, articulo, titulo, sintesis })),
          indicaciones: cat.indicaciones.npc.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "No se pudo generar el caso.");
      agregar(json.caso);
      setCaso(json.caso);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el caso.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <Link href="/casos" className="tactil inline-flex items-center gap-2 self-start text-sm text-niebla hover:text-papel">
        <ArrowLeft size={16} /> Volver a los casos
      </Link>
      <Encabezado
        titulo="Crear un caso con IA"
        bajada="Claude redacta un expediente ficticio con hechos, prueba documental y testigos de ficha cerrada. Las normas se eligen solo de la base verificada del simulador."
      />

      {ia === false && (
        <p className="rounded-xl border border-sol/40 bg-sol/10 p-4 text-sm">
          Para generar casos hace falta configurar la clave de la API de Anthropic en el servidor (variable ANTHROPIC_API_KEY en .env.local). Mientras tanto podés litigar los casos curados.
        </p>
      )}

      <section className="flex flex-col gap-6">
        <div>
          <p className="mb-2 text-sm font-semibold">{mayuscula(V.fuero)}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(FUEROS) as Fuero[]).map((f) => (
              <button
                key={f}
                onClick={() => setFuero(f)}
                aria-pressed={fuero === f}
                className={cx("rounded-full border px-4 py-1.5 text-sm", fuero === f ? "border-celeste bg-celeste/15" : "border-linea text-niebla hover:text-papel")}
              >
                {FUEROS[f].nombre}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="tema" className="mb-2 block text-sm font-semibold">
            ¿De qué trata? <span className="font-normal text-niebla">(opcional)</span>
          </label>
          <textarea
            id="tema"
            value={tema}
            onChange={(e) => setTema(e.target.value)}
            maxLength={600}
            rows={3}
            placeholder={EJEMPLOS[fuero]}
            className="w-full resize-none rounded-xl border border-linea bg-pizarra px-4 py-3 outline-none focus:border-celeste"
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Dificultad</p>
          <div className="flex gap-2">
            {([1, 2, 3] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDificultad(d)}
                aria-pressed={dificultad === d}
                className={cx("rounded-full border px-4 py-1.5 text-sm", dificultad === d ? "border-celeste bg-celeste/15" : "border-linea text-niebla hover:text-papel")}
              >
                {DIFICULTAD[d]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Boton onClick={generar} disabled={cargando || ia === false} className="px-6 py-3">
            <Sparkles size={16} /> Generar expediente
          </Boton>
          {cargando && <Cargando texto="Redactando hechos, prueba y testigos… puede tardar un minuto." />}
        </div>
        {error && <p className="rounded-xl border border-sello/40 bg-sello/10 p-3 text-sm">{error}</p>}
      </section>

      {caso && (
        <section className="flex flex-col gap-4">
          <Caratula caso={caso} />
          <p className="text-sm text-niebla">
            {caso.testigos.length} testigos · {caso.prueba.length} documentos · {caso.normas.length} normas verificadas. Quedó guardado en tus casos.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <BotonLink href={`/sala/${caso.id}`} className="px-6 py-3">
              Preparar audiencia
            </BotonLink>
            {docente && (
              <Boton
                variante="secundario"
                disabled={publicado}
                onClick={() =>
                  actualizarCatedra((a) => {
                    if (!a.casos.propios.some((c) => c.id === caso.id)) a.casos.propios.push(caso);
                  })
                }
                className="px-5 py-3"
              >
                {publicado ? <Check size={16} /> : <Landmark size={16} />}
                {publicado ? "Publicado en tu cátedra" : "Publicar en mi cátedra"}
              </Boton>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
