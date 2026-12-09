"use client";

import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { NormaCatedra } from "@/lib/catalogo";
import { FUEROS } from "@/lib/casos";
import { useCatalogo, useCatedra } from "@/lib/catedra";
import { segun } from "@/lib/edicion";
import { NORMAS, etiquetaNorma, normaIdDe } from "@/lib/normas";
import type { Fuero, Norma } from "@/lib/types";
import { Boton, Chip, Solapa, cx } from "../ui";
import { Bloque, CAMPO, Interruptor, MarcaAjuste } from "./controles";

const FUEROS_LISTA = Object.keys(FUEROS) as Fuero[];

export function Normativa() {
  const cat = useCatalogo();
  const ajustes = useCatedra((s) => s.ajustes);
  const actualizar = useCatedra((s) => s.actualizar);
  const [busca, setBusca] = useState("");
  const [cuerpo, setCuerpo] = useState<string | "todos">("todos");
  const [nueva, setNueva] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);

  const ocultas = new Set(ajustes?.normativa.ocultas ?? []);
  const editadas = ajustes?.normativa.editadas ?? {};
  const agregadas = ajustes?.normativa.agregadas ?? [];
  const todas: (Norma & { propia?: NormaCatedra })[] = [
    ...NORMAS.map((n) => ({ ...n, ...(editadas[n.id] ?? {}) })),
    ...agregadas.map((n) => ({ ...n, propia: n })),
  ];
  const q = busca.trim().toLowerCase();
  const visibles = todas.filter(
    (n) => (cuerpo === "todos" || n.cuerpo === cuerpo) && (!q || `${etiquetaNorma(n)} ${n.titulo} ${n.sintesis}`.toLowerCase().includes(q)),
  );
  const cuerpos = [...new Set(todas.map((n) => n.cuerpo))];

  return (
    <div className="flex flex-col gap-8">
      <Bloque
        titulo="Base normativa"
        bajada="Las normas que los personajes pueden citar y contra las que se verifica cada cita de tus estudiantes. Podés ajustar la síntesis, dejar de usar una norma o sumar las de tu jurisdicción, como un código procesal provincial."
        onRestablecer={() => actualizar((a) => void ((a.normativa.editadas = {}), (a.normativa.ocultas = [])))}
      >
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[220px] flex-1">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-niebla" aria-hidden />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por artículo o tema" className={cx(CAMPO, "pl-8")} aria-label="Buscar normas" />
          </label>
          <Boton variante={nueva ? "fantasma" : "secundario"} onClick={() => setNueva((v) => !v)} className="py-2">
            {nueva ? <X size={15} /> : <Plus size={15} />} {nueva ? "Cerrar" : "Agregar norma"}
          </Boton>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por cuerpo normativo">
          {["todos", ...cuerpos].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cuerpo === c}
              onClick={() => setCuerpo(c)}
              className={cx(
                "rounded-md border px-2.5 py-1 text-[12px] transition-colors",
                cuerpo === c ? "border-celeste/70 bg-celeste/10 text-papel" : "border-linea text-niebla hover:text-papel",
              )}
            >
              {c === "todos" ? "Todas" : c}
            </button>
          ))}
        </div>

        {nueva && <NuevaNorma onListo={() => setNueva(false)} />}

        <ul className="flex flex-col">
          {visibles.map((n) => {
            const oculta = ocultas.has(n.id);
            const ajustada = Boolean(editadas[n.id]);
            return (
              <li key={n.id} className="flex items-start gap-3 border-b border-linea/40 py-3 last:border-0">
                <Interruptor
                  activo={!oculta}
                  onCambiar={(v) =>
                    actualizar((a) => {
                      a.normativa.ocultas = v ? a.normativa.ocultas.filter((x) => x !== n.id) : [...a.normativa.ocultas, n.id];
                    })
                  }
                  etiqueta={`Usar ${etiquetaNorma(n)}`}
                  className="mt-0.5"
                />
                <div className="min-w-0 flex-1">
                  <p className={cx("text-[14px]", oculta && "text-niebla")}>
                    <span className="font-semibold text-manila">{etiquetaNorma(n)}</span> <span className="text-niebla">· {n.titulo}</span>
                    {(ajustada || n.propia) && <MarcaAjuste />}
                    {n.propia && (
                      <span className="ml-2 inline-flex gap-1 align-middle">
                        {n.propia.fueros.map((f) => (
                          <Solapa key={f} fuero={f} />
                        ))}
                      </span>
                    )}
                  </p>
                  {editando === n.id ? (
                    <EditarNorma
                      norma={n}
                      onGuardar={(titulo, sintesis) => {
                        actualizar((a) => {
                          const propia = a.normativa.agregadas.find((x) => x.id === n.id);
                          if (propia) Object.assign(propia, { titulo, sintesis });
                          else a.normativa.editadas[n.id] = { titulo, sintesis };
                        });
                        setEditando(null);
                      }}
                      onCancelar={() => setEditando(null)}
                    />
                  ) : (
                    <p className={cx("mt-0.5 text-[13px] leading-snug", oculta ? "text-niebla/60" : "text-niebla")}>{n.sintesis}</p>
                  )}
                </div>
                {editando !== n.id && (
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => setEditando(n.id)} className="tactil grid size-7 place-items-center rounded-md text-niebla hover:bg-pizarra hover:text-papel" aria-label={`Editar ${etiquetaNorma(n)}`}>
                      <Pencil size={13} />
                    </button>
                    {n.propia && (
                      <button
                        type="button"
                        onClick={() => actualizar((a) => void (a.normativa.agregadas = a.normativa.agregadas.filter((x) => x.id !== n.id)))}
                        className="tactil grid size-7 place-items-center rounded-md text-niebla hover:bg-sello/15 hover:text-sello-claro"
                        aria-label={`Quitar ${etiquetaNorma(n)}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
          {!visibles.length && <li className="py-6 text-center text-sm text-niebla">No hay normas que coincidan con la búsqueda.</li>}
        </ul>
      </Bloque>

      {cat.cuerposExtra.length > 0 && (
        <Bloque
          titulo="Cuerpos normativos de la cátedra"
          bajada={segun(
            "Se reconocen al citar: «art. 361 CPP Tucumán» o «art. 361 de la Ley 8933».",
            "Se reconocen al citar: «art. 9 LEIV» o «art. 9 de la Ley Especial Integral para una Vida Libre de Violencia para las Mujeres».",
          )}
        >
          <ul className="flex flex-wrap gap-2">
            {cat.cuerposExtra.map((c) => (
              <li key={c.sigla}>
                <Chip tono="violeta">
                  {c.sigla} · {c.nombre} ({c.ley})
                </Chip>
              </li>
            ))}
          </ul>
        </Bloque>
      )}
    </div>
  );
}

function EditarNorma({ norma, onGuardar, onCancelar }: { norma: Norma; onGuardar: (titulo: string, sintesis: string) => void; onCancelar: () => void }) {
  const [titulo, setTitulo] = useState(norma.titulo);
  const [sintesis, setSintesis] = useState(norma.sintesis);
  return (
    <div className="mt-2 flex flex-col gap-2">
      <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} className={CAMPO} aria-label="Título" />
      <textarea value={sintesis} onChange={(e) => setSintesis(e.target.value)} rows={4} maxLength={2000} className={cx(CAMPO, "resize-y text-[13px]")} aria-label="Síntesis" />
      <div className="flex gap-2">
        <Boton onClick={() => onGuardar(titulo.trim() || norma.titulo, sintesis.trim() || norma.sintesis)} disabled={!titulo.trim() || !sintesis.trim()} className="py-1.5">
          Guardar
        </Boton>
        <Boton variante="fantasma" onClick={onCancelar} className="py-1.5">
          Cancelar
        </Boton>
      </div>
    </div>
  );
}

function NuevaNorma({ onListo }: { onListo: () => void }) {
  const cat = useCatalogo();
  const actualizar = useCatedra((s) => s.actualizar);
  const siglas = Object.keys(cat.cuerpos);
  const [cuerpo, setCuerpo] = useState<string>("nuevo");
  const [sigla, setSigla] = useState("");
  const [nombre, setNombre] = useState("");
  const [ley, setLey] = useState("");
  const [articulo, setArticulo] = useState("");
  const [titulo, setTitulo] = useState("");
  const [sintesis, setSintesis] = useState("");
  const [fueros, setFueros] = useState<Fuero[]>([]);
  const [error, setError] = useState<string | null>(null);

  const nuevoCuerpo = cuerpo === "nuevo";
  const siglaFinal = nuevoCuerpo ? sigla.trim() : cuerpo;
  const listo = siglaFinal && articulo.trim() && titulo.trim() && sintesis.trim() && fueros.length && (!nuevoCuerpo || (nombre.trim() && ley.trim()));

  const guardar = () => {
    const id = normaIdDe(siglaFinal, articulo.trim());
    if (cat.normasPorId[id] || NORMAS.some((n) => n.id === id)) {
      setError(`Ya hay una norma ${id} en la base. Editala en la lista.`);
      return;
    }
    if (nuevoCuerpo && siglas.includes(siglaFinal)) {
      setError(`Ya existe el cuerpo ${siglaFinal}: elegilo de la lista.`);
      return;
    }
    actualizar((a) => {
      if (nuevoCuerpo) a.normativa.cuerpos.push({ sigla: siglaFinal, nombre: nombre.trim(), ley: ley.trim() });
      a.normativa.agregadas.push({ id, cuerpo: siglaFinal, articulo: articulo.trim(), titulo: titulo.trim(), sintesis: sintesis.trim(), fueros });
    });
    onListo();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (listo) guardar();
      }}
      className="flex flex-col gap-3 rounded-xl border border-violeta/30 bg-violeta/[0.04] p-4"
    >
      <p className="text-[13px] text-niebla">Escribí una síntesis fiel, no la transcripción: así la usan los personajes y así la ven tus estudiantes.</p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
          Cuerpo normativo
          <select value={cuerpo} onChange={(e) => setCuerpo(e.target.value)} className={CAMPO}>
            <option value="nuevo">Nuevo cuerpo normativo…</option>
            {siglas.map((s) => (
              <option key={s} value={s}>
                {s} · {cat.cuerpos[s].nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
          Artículo
          <input value={articulo} onChange={(e) => setArticulo(e.target.value)} placeholder="361" maxLength={30} className={CAMPO} />
        </label>
      </div>
      {nuevoCuerpo && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[9rem_minmax(0,1fr)_9rem]">
          <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
            Sigla
            <input value={sigla} onChange={(e) => setSigla(e.target.value)} placeholder={segun("CPP Tucumán", "LEIV")} maxLength={40} className={CAMPO} />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
            Nombre
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={segun("Código Procesal Penal de Tucumán", "Ley Especial Integral para una Vida Libre de Violencia para las Mujeres")}
              maxLength={160}
              className={CAMPO}
            />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
            Ley
            <input value={ley} onChange={(e) => setLey(e.target.value)} placeholder={segun("Ley 8933", "Decreto Legislativo 520")} maxLength={80} className={CAMPO} />
          </label>
        </div>
      )}
      <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
        Título
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Objeciones en el examen de testigos" maxLength={200} className={CAMPO} />
      </label>
      <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
        Síntesis
        <textarea value={sintesis} onChange={(e) => setSintesis(e.target.value)} rows={3} maxLength={2000} className={cx(CAMPO, "resize-y")} />
      </label>
      <div className="flex flex-col gap-1.5">
        <p className="text-[12.5px] text-niebla">{segun("Rige en los casos del fuero", "Rige en los casos de la materia")}</p>
        <div className="flex flex-wrap gap-2">
          {FUEROS_LISTA.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={fueros.includes(f)}
              onClick={() => setFueros((xs) => (xs.includes(f) ? xs.filter((x) => x !== f) : [...xs, f]))}
              className={cx(
                "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px]",
                fueros.includes(f) ? "border-celeste/70 bg-celeste/10" : "border-linea text-niebla hover:text-papel",
              )}
            >
              <Solapa fuero={f} /> {FUEROS[f].nombre}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="text-[13px] text-sello-claro">{error}</p>}
      <div>
        <Boton type="submit" disabled={!listo}>
          Agregar a la base
        </Boton>
      </div>
    </form>
  );
}
