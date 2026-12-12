"use client";

import { Landmark } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CasosCatedra, Indicaciones } from "@/components/catedra/casos";
import { CAMPO } from "@/components/catedra/controles";
import { CursoCatedra } from "@/components/catedra/curso";
import { Dificultad } from "@/components/catedra/dificultad";
import { Estudiantes } from "@/components/catedra/estudiantes";
import { Jurisprudencia } from "@/components/catedra/jurisprudencia";
import { Normativa } from "@/components/catedra/normativa";
import { Tecnicas } from "@/components/catedra/tecnicas";
import { Boton, BotonLink, Encabezado, cx } from "@/components/ui";
import { useCatalogo, useCatedra } from "@/lib/catedra";
import { abrirCurso, useCuenta } from "@/lib/cuenta";
import { MOTIVOS } from "@/lib/procedimiento";
import { RIVALES } from "@/lib/npcs";
import { useStore } from "@/lib/store";
import { cuentasDisponibles } from "@/lib/supabase";

type Seccion = "tecnicas" | "dificultad" | "normativa" | "jurisprudencia" | "casos" | "indicaciones" | "estudiantes";

// El seguimiento del curso va primero: es lo que el docente mira cada semana; las reglas se tocan de vez en cuando.
const SECCIONES: { id: Seccion; nombre: string }[] = [
  { id: "estudiantes", nombre: "Estudiantes" },
  { id: "tecnicas", nombre: "Técnicas" },
  { id: "dificultad", nombre: "Dificultad" },
  { id: "normativa", nombre: "Normativa" },
  { id: "jurisprudencia", nombre: "Jurisprudencia" },
  { id: "casos", nombre: "Casos" },
  { id: "indicaciones", nombre: "Indicaciones" },
];

const BAJADA =
  "El simulador se gestiona solo: los personajes se adaptan a cada estudiante y el motor elige caso y rival según su desempeño. Acá fijás las reglas dentro de las que se mueve.";

export default function Catedra() {
  const perfil = useStore((s) => s.perfil);
  const ajustes = useCatedra((s) => s.ajustes);
  const docente = perfil?.nivel === "docente";

  if (!docente) return <SinPerfilDocente />;
  if (!ajustes) return <AbrirCatedra />;
  return <Panel />;
}

function SinPerfilDocente() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Encabezado titulo="Cátedra" bajada={BAJADA} />
      <p className="text-[15px] leading-relaxed">
        Esta sección es para docentes: ajustan técnicas, dificultad, normativa, jurisprudencia y casos para su curso. Tu perfil es de estudiante.
      </p>
      <div>
        <Boton variante="secundario" onClick={() => useStore.setState((s) => (s.perfil ? { perfil: { ...s.perfil, nivel: "docente" } } : s))}>
          <Landmark size={16} /> Soy docente: usar este navegador como docente
        </Boton>
      </div>
    </div>
  );
}

function AbrirCatedra() {
  const activar = useCatedra((s) => s.activar);
  const usuario = useCuenta((s) => s.usuario);
  const listo = useCuenta((s) => s.listo);
  const [curso, setCurso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Encabezado titulo="Cátedra" bajada={BAJADA} />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const nombre = curso.trim() || "Mi curso";
          if (!usuario) return activar(nombre);
          // Con cuenta, el curso nace en la cuenta con su código de inscripción.
          setOcupado(true);
          const err = await abrirCurso(nombre);
          setOcupado(false);
          if (err) setError(err);
        }}
        className="flex flex-col gap-3"
      >
        <label htmlFor="curso" className="text-[14px] font-semibold">
          ¿Cómo se llama tu curso o comisión?
        </label>
        <input id="curso" value={curso} onChange={(e) => setCurso(e.target.value)} placeholder="Práctica Procesal III · Comisión B" maxLength={120} className={CAMPO} />
        <p className="text-[13px] text-niebla">
          Arrancás con la base completa del simulador. Todo lo que cambies se puede volver a la base.
          {usuario && " El curso se crea en tu cuenta con un código para que se inscriban tus estudiantes."}
        </p>
        {cuentasDisponibles && listo && !usuario && (
          <p className="text-[13px] text-niebla">
            Sin cuenta, la cátedra queda en este navegador.{" "}
            <Link href="/cuenta" className="font-semibold text-papel underline underline-offset-2">
              Entrá con tu cuenta
            </Link>{" "}
            para tener un código de inscripción.
          </p>
        )}
        {error && (
          <p role="alert" className="text-[13px] text-sello-claro">
            {error}
          </p>
        )}
        <div>
          <Boton type="submit" disabled={ocupado}>
            <Landmark size={16} /> Abrir la cátedra
          </Boton>
        </div>
      </form>
    </div>
  );
}

function Panel() {
  const cat = useCatalogo();
  const ajustes = useCatedra((s) => s.ajustes)!;
  const cursoId = useCatedra((s) => s.cursoDocente?.id ?? "local");
  const actualizar = useCatedra((s) => s.actualizar);
  const desactivar = useCatedra((s) => s.desactivar);
  const [seccion, setSeccion] = useState<Seccion>("estudiantes");
  const secciones = SECCIONES;

  const propiasNormas = ajustes.normativa.agregadas.length;
  const verificados = cat.fallos.filter((f) => f.verificado).length;

  return (
    <div className="flex flex-col gap-8">
      <Encabezado
        titulo="Cátedra"
        bajada={BAJADA}
        accion={
          <BotonLink href="/" variante="secundario">
            Probar como estudiante
          </BotonLink>
        }
      />

      <div className="flex flex-col gap-4">
        <label className="flex max-w-md flex-col gap-1 text-[12.5px] text-niebla">
          Curso
          <input
            // Se rearma al cambiar de curso o si el nombre cambia por otra vía (otro dispositivo): no arrastra texto viejo.
            key={`${cursoId}:${ajustes.curso}`}
            defaultValue={ajustes.curso}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v && v !== ajustes.curso) actualizar((a) => void (a.curso = v));
            }}
            maxLength={120}
            className={cx(CAMPO, "text-[15px] font-semibold text-papel")}
          />
        </label>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-linea/60 py-3 sm:grid-cols-5">
          <Dato termino="Objeciones" valor={`${cat.motivosActivos.length}/${Object.keys(MOTIVOS).length}`} />
          <Dato termino="Contrapartes" valor={`${cat.rivalesActivos.length}/${RIVALES.length}`} />
          <Dato termino="Normas" valor={String(cat.normas.length)} nota={propiasNormas ? `${propiasNormas} propias` : undefined} />
          <Dato termino="Fallos" valor={String(cat.fallos.length)} nota={`${verificados} verificados`} />
          <Dato termino="Casos" valor={String(cat.casos.length)} />
        </dl>
        <CursoCatedra />
      </div>

      <nav className="-mx-5 flex gap-1 overflow-x-auto border-b border-linea/60 px-5 lg:mx-0 lg:px-0" role="tablist" aria-label="Secciones de la cátedra">
        {secciones.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={seccion === s.id}
            onClick={() => setSeccion(s.id)}
            className={cx(
              "relative shrink-0 px-3.5 py-2.5 text-[14px] transition-colors",
              seccion === s.id ? "font-semibold text-papel" : "text-niebla hover:text-papel",
            )}
          >
            {s.nombre}
            {seccion === s.id && <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-t bg-violeta" aria-hidden />}
          </button>
        ))}
      </nav>

      <div role="tabpanel" aria-label={SECCIONES.find((s) => s.id === seccion)?.nombre}>
        {seccion === "tecnicas" && <Tecnicas />}
        {seccion === "dificultad" && <Dificultad />}
        {seccion === "normativa" && <Normativa />}
        {seccion === "jurisprudencia" && <Jurisprudencia />}
        {seccion === "casos" && <CasosCatedra />}
        {seccion === "indicaciones" && <Indicaciones />}
        {seccion === "estudiantes" && <Estudiantes />}
      </div>

      <footer className="border-t border-linea/60 pt-5">
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Se borran todos los ajustes de la cátedra en este navegador y vuelve a regir la base del simulador. ¿Continuar?")) desactivar();
          }}
          className="text-[12.5px] text-niebla hover:text-sello-claro"
        >
          Cerrar la cátedra en este navegador
        </button>
      </footer>
    </div>
  );
}

function Dato({ termino, valor, nota }: { termino: string; valor: string; nota?: string }) {
  return (
    <div>
      <dt className="text-[12px] text-niebla">{termino}</dt>
      <dd className="flex items-baseline gap-2">
        <span className="cifra text-[24px] font-bold leading-none">{valor}</span>
        {nota && <span className="text-[11.5px] text-niebla">{nota}</span>}
      </dd>
    </div>
  );
}
