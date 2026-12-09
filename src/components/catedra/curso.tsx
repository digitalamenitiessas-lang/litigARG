"use client";

import { Check, Copy, LoaderCircle, Plus } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Boton, cx } from "@/components/ui";
import { useCatedra } from "@/lib/catedra";
import { abrirCurso, editarCurso, publicar, useCuenta } from "@/lib/cuenta";
import { cuentasDisponibles } from "@/lib/supabase";
import { CAMPO } from "./controles";

const CAJA = "rounded-lg border border-violeta/30 bg-violeta/[0.06] px-4 py-3 text-[13px] leading-relaxed";

/** Dónde viven los ajustes: este navegador, o un curso de la cuenta con su código de inscripción. */
export function CursoCatedra() {
  const listo = useCuenta((s) => s.listo);
  const usuario = useCuenta((s) => s.usuario);
  const curso = useCatedra((s) => s.cursoDocente);

  if (!cuentasDisponibles || (listo && !usuario)) {
    return (
      <p className={cx(CAJA, "max-w-[75ch]")}>
        <span className="font-semibold text-violeta-claro">Modo local.</span> Los ajustes se guardan en este navegador y los ves aplicados en tus propias audiencias.
        {cuentasDisponibles && (
          <>
            {" "}
            Para que tus estudiantes los reciban,{" "}
            <Link href="/cuenta" className="font-semibold text-papel underline underline-offset-2">
              entrá con tu cuenta
            </Link>
            : vas a tener un código de inscripción para el curso.
          </>
        )}
      </p>
    );
  }
  if (!listo) return null;
  return curso ? <ConCurso /> : <SinCurso />;
}

function SinCurso() {
  const ajustes = useCatedra((s) => s.ajustes)!;
  const dictados = useCuenta((s) => s.dictados);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const crear = async () => {
    setOcupado(true);
    const e = (await abrirCurso(ajustes.curso)) ?? (await publicar());
    setError(e);
    setOcupado(false);
  };

  return (
    <div className={cx(CAJA, "flex max-w-[75ch] flex-col gap-3")}>
      <p>
        <span className="font-semibold text-violeta-claro">Todavía sin curso.</span> Estos ajustes están solo en este navegador. Creá el curso en tu cuenta y
        tus estudiantes se inscriben con un código.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Boton onClick={crear} disabled={ocupado} className="bg-violeta hover:bg-violeta-claro">
          {ocupado && <LoaderCircle size={15} className="animate-spin" />}
          Crear el curso y publicar
        </Boton>
        {dictados.length > 0 && <ElegirCurso etiqueta="O seguir con uno tuyo" />}
      </div>
      {error && (
        <p role="alert" className="text-sello-claro">
          {error}
        </p>
      )}
    </div>
  );
}

function ConCurso() {
  const ajustes = useCatedra((s) => s.ajustes)!;
  const curso = useCatedra((s) => s.cursoDocente)!;
  const dictados = useCuenta((s) => s.dictados);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [nuevo, setNuevo] = useState<string | null>(null);
  const sinPublicar = !curso.publicado || ajustes.actualizado > curso.publicado;

  const alPublicar = async () => {
    setOcupado(true);
    setError(await publicar());
    setOcupado(false);
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(curso.codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Sin permiso de portapapeles: el código queda a la vista para copiarlo a mano.
    }
  };

  const crearOtro = async (e: FormEvent) => {
    e.preventDefault();
    if (!nuevo?.trim()) return;
    if (sinPublicar && !window.confirm(`Hay cambios sin publicar en "${curso.nombre}". El curso nuevo arranca con estos ajustes y "${curso.nombre}" queda como estaba publicado. ¿Continuar?`)) return;
    setOcupado(true);
    const e2 = await abrirCurso(nuevo);
    setError(e2);
    if (!e2) {
      useCatedra.getState().actualizar((a) => void (a.curso = nuevo.trim()));
      setError(await publicar());
      setNuevo(null);
    }
    setOcupado(false);
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-violeta/35 bg-violeta/[0.06] p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-[12.5px] text-niebla">Código de inscripción</p>
          <p className="font-maquina text-[32px] font-bold leading-tight tracking-[0.28em] text-violeta-claro">{curso.codigo}</p>
          <p className="text-[12.5px] text-niebla">Tus estudiantes lo cargan en Cuenta y practican con lo que publiques.</p>
        </div>
        <button type="button" onClick={copiar} className="tactil flex items-center gap-1.5 text-[13px] text-niebla hover:text-papel">
          {copiado ? <Check size={14} className="text-ruda" /> : <Copy size={14} />} {copiado ? "Copiado" : "Copiar código"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-violeta/20 pt-3.5">
        <p className="text-[13.5px]" role="status">
          {sinPublicar ? (
            <span className="text-sol">{curso.publicado ? "Hay cambios sin publicar: tus estudiantes todavía ven la versión anterior." : "Todavía no publicaste: tus estudiantes practican con la base."}</span>
          ) : (
            <span className="text-niebla">Publicado el {fechaHora(curso.publicado!)}. Tus estudiantes ven esta versión.</span>
          )}
        </p>
        <Boton onClick={alPublicar} disabled={!sinPublicar || ocupado} className="bg-violeta hover:bg-violeta-claro">
          {ocupado && <LoaderCircle size={15} className="animate-spin" />}
          Publicar para el curso
        </Boton>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
        {dictados.length > 1 && <ElegirCurso etiqueta="Editar otro curso" />}
        {nuevo === null ? (
          <button type="button" onClick={() => setNuevo("")} className="tactil flex items-center gap-1.5 text-niebla hover:text-papel">
            <Plus size={14} /> Abrir otro curso
          </button>
        ) : (
          <form onSubmit={crearOtro} className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <input
              autoFocus
              value={nuevo}
              onChange={(e) => setNuevo(e.target.value)}
              placeholder="Nombre del curso o comisión"
              maxLength={120}
              aria-label="Nombre del curso nuevo"
              className={cx(CAMPO, "min-w-0 flex-1 sm:w-64")}
            />
            <Boton type="submit" variante="secundario" disabled={!nuevo.trim() || ocupado}>
              Crear
            </Boton>
            <button type="button" onClick={() => setNuevo(null)} className="tactil text-niebla hover:text-papel">
              Cancelar
            </button>
          </form>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-sello-claro">
          {error}
        </p>
      )}
    </div>
  );
}

function ElegirCurso({ etiqueta }: { etiqueta: string }) {
  const dictados = useCuenta((s) => s.dictados);
  const actual = useCatedra((s) => s.cursoDocente);
  const ajustes = useCatedra((s) => s.ajustes);
  const [error, setError] = useState<string | null>(null);

  const cambiar = async (id: string) => {
    if (!id || id === actual?.id) return;
    const sinPublicar = ajustes && (!actual || !actual.publicado || ajustes.actualizado > actual.publicado);
    if (sinPublicar && !window.confirm("Los cambios sin publicar de este borrador se descartan. ¿Cambiar de curso?")) return;
    setError(await editarCurso(id));
  };

  return (
    <label className="flex items-center gap-2 text-niebla">
      {etiqueta}
      <select
        value={actual?.id ?? ""}
        onChange={(e) => void cambiar(e.target.value)}
        className="rounded-md border border-linea bg-tinta-hondo/60 px-2 py-1.5 text-[13px] text-papel outline-none focus:border-celeste"
      >
        {!actual && <option value="">Elegí un curso</option>}
        {dictados.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre} · {c.codigo}
          </option>
        ))}
      </select>
      {error && <span className="text-sello-claro">{error}</span>}
    </label>
  );
}

function fechaHora(ms: number): string {
  const d = new Date(ms);
  return `${d.toLocaleDateString("es-AR", { day: "numeric", month: "short" })} a las ${d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`;
}
