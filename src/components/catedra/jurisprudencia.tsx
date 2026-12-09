"use client";

import { BadgeCheck, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { FUEROS } from "@/lib/casos";
import { useCatalogo, useCatedra } from "@/lib/catedra";
import { V, mayuscula, segun } from "@/lib/edicion";
import { FALLOS, fechaFallo, type Fallo } from "@/lib/jurisprudencia";
import { etiquetaNorma } from "@/lib/normas";
import type { Fuero } from "@/lib/types";
import { Boton, Solapa, cx } from "../ui";
import { Bloque, CAMPO, Interruptor, MarcaAjuste } from "./controles";

const FUEROS_LISTA = Object.keys(FUEROS) as Fuero[];

export function Jurisprudencia() {
  const ajustes = useCatedra((s) => s.ajustes);
  const actualizar = useCatedra((s) => s.actualizar);
  const [form, setForm] = useState<Fallo | "nuevo" | null>(null);

  const ocultos = new Set(ajustes?.jurisprudencia.ocultos ?? []);
  const editados = ajustes?.jurisprudencia.editados ?? {};
  const todos: Fallo[] = [...FALLOS.map((f) => ({ ...f, ...(editados[f.id] ?? {}) })), ...(ajustes?.jurisprudencia.agregados ?? [])];
  const verificados = todos.filter((f) => f.verificado && !ocultos.has(f.id)).length;

  const fijar = (f: Fallo, cambio: Partial<Fallo>) =>
    actualizar((a) => {
      const propio = a.jurisprudencia.agregados.find((x) => x.id === f.id);
      if (propio) Object.assign(propio, cambio);
      else a.jurisprudencia.editados[f.id] = { ...a.jurisprudencia.editados[f.id], ...cambio };
    });

  return (
    <Bloque
      titulo="Jurisprudencia"
      bajada={
        <>
          Los precedentes que los personajes pueden invocar y que tus estudiantes ven en el expediente. Se asocian a un caso por sus normas o porque los asignás vos. Los de base llegan sin verificar: controlalos contra la fuente y marcalos. {verificados} de {todos.length - ocultos.size} verificados.
        </>
      }
      onRestablecer={() => actualizar((a) => void ((a.jurisprudencia.editados = {}), (a.jurisprudencia.ocultos = [])))}
    >
      <div>
        <Boton variante={form === "nuevo" ? "fantasma" : "secundario"} onClick={() => setForm(form === "nuevo" ? null : "nuevo")} className="py-2">
          {form === "nuevo" ? <X size={15} /> : <Plus size={15} />} {form === "nuevo" ? "Cerrar" : "Agregar fallo"}
        </Boton>
      </div>
      {form === "nuevo" && (
        <FormFallo
          onGuardar={(f) => {
            actualizar((a) => void a.jurisprudencia.agregados.push(f));
            setForm(null);
          }}
          onCancelar={() => setForm(null)}
        />
      )}

      <ul className="flex flex-col">
        {todos.map((f) => {
          const oculto = ocultos.has(f.id);
          const propio = f.origen === "catedra";
          if (form !== "nuevo" && form?.id === f.id) {
            return (
              <li key={f.id} className="border-b border-linea/40 py-3">
                <FormFallo
                  inicial={f}
                  onGuardar={(x) => {
                    fijar(f, x);
                    setForm(null);
                  }}
                  onCancelar={() => setForm(null)}
                />
              </li>
            );
          }
          return (
            <li key={f.id} className="flex items-start gap-3 border-b border-linea/40 py-3.5 last:border-0">
              <Interruptor
                activo={!oculto}
                onCambiar={(v) =>
                  actualizar((a) => {
                    a.jurisprudencia.ocultos = v ? a.jurisprudencia.ocultos.filter((x) => x !== f.id) : [...a.jurisprudencia.ocultos, f.id];
                  })
                }
                etiqueta={`Usar el fallo ${f.nombreCorto}`}
                className="mt-0.5"
              />
              <div className={cx("min-w-0 flex-1", oculto && "opacity-55")}>
                <p className="text-[14px]">
                  <span className="font-semibold text-manila">«{f.nombreCorto}»</span>{" "}
                  <span className="text-niebla">
                    · {f.tribunal}, {fechaFallo(f)}
                  </span>
                  {(propio || editados[f.id]) && <MarcaAjuste />}
                  <span className="ml-2 inline-flex gap-1 align-middle">
                    {f.fueros.map((x) => (
                      <Solapa key={x} fuero={x} />
                    ))}
                  </span>
                </p>
                <p className="mt-0.5 text-[12px] italic text-niebla">{f.autos}</p>
                <p className="mt-1.5 max-w-[75ch] text-[13px] leading-relaxed">{f.sumario}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
                  <button
                    type="button"
                    aria-pressed={f.verificado}
                    onClick={() => fijar(f, { verificado: !f.verificado })}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1",
                      f.verificado ? "border-ruda/50 bg-ruda/10 text-ruda-tinta" : "border-linea text-niebla hover:border-ruda/50 hover:text-ruda",
                    )}
                  >
                    <BadgeCheck size={13} /> {f.verificado ? "Verificado por la cátedra" : "Marcar como verificado"}
                  </button>
                  {f.normas.length > 0 && <span className="text-niebla">Normas: {f.normas.join(", ")}</span>}
                  {f.fuente && (
                    <a href={f.fuente} target="_blank" rel="noreferrer" className="tactil inline-flex items-center gap-1 text-celeste hover:text-celeste-claro">
                      Fuente <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => setForm(f)} className="tactil grid size-7 place-items-center rounded-md text-niebla hover:bg-pizarra hover:text-papel" aria-label={`Editar ${f.nombreCorto}`}>
                  <Pencil size={13} />
                </button>
                {propio && (
                  <button
                    type="button"
                    onClick={() => actualizar((a) => void (a.jurisprudencia.agregados = a.jurisprudencia.agregados.filter((x) => x.id !== f.id)))}
                    className="tactil grid size-7 place-items-center rounded-md text-niebla hover:bg-sello/15 hover:text-sello-claro"
                    aria-label={`Quitar ${f.nombreCorto}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Bloque>
  );
}

function FormFallo({ inicial, onGuardar, onCancelar }: { inicial?: Fallo; onGuardar: (f: Fallo) => void; onCancelar: () => void }) {
  const cat = useCatalogo();
  const [nombreCorto, setNombreCorto] = useState(inicial?.nombreCorto ?? "");
  const [autos, setAutos] = useState(inicial?.autos ?? "");
  const [tribunal, setTribunal] = useState(inicial?.tribunal ?? "");
  const [fecha, setFecha] = useState(inicial?.fecha ?? "");
  const [fueros, setFueros] = useState<Fuero[]>(inicial?.fueros ?? []);
  const [normas, setNormas] = useState<string[]>(inicial?.normas ?? []);
  const [casos, setCasos] = useState<string[]>(inicial?.casos ?? []);
  const [sumario, setSumario] = useState(inicial?.sumario ?? "");
  const [fuente, setFuente] = useState(inicial?.fuente ?? "");

  const normasPosibles = cat.normas.filter((n) => cat.casos.some((c) => fueros.includes(c.fuero) && c.normas.includes(n.id)) || normas.includes(n.id));
  const casosPosibles = cat.casos.filter((c) => fueros.includes(c.fuero));
  const listo = nombreCorto.trim() && autos.trim() && tribunal.trim() && /^\d{4}(-\d{2}-\d{2})?$/.test(fecha) && fueros.length && sumario.trim();
  const alternar = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!listo) return;
        onGuardar({
          id: inicial?.id ?? `catedra-${Date.now().toString(36)}`,
          nombreCorto: nombreCorto.trim(),
          autos: autos.trim(),
          tribunal: tribunal.trim(),
          fecha,
          fueros,
          normas,
          casos,
          sumario: sumario.trim(),
          fuente: fuente.trim() || undefined,
          verificado: inicial?.verificado ?? true,
          origen: inicial?.origen ?? "catedra",
        });
      }}
      className="flex flex-col gap-3 rounded-xl border border-violeta/30 bg-violeta/[0.04] p-4"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
          Nombre con que se cita
          <input value={nombreCorto} onChange={(e) => setNombreCorto(e.target.value)} placeholder={segun("Vizzoti", "135-CAL-2021")} maxLength={80} className={CAMPO} />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
          Autos
          <input
            value={autos}
            onChange={(e) => setAutos(e.target.value)}
            placeholder={segun("Apellido, Nombre c/ Demandada s/ objeto", "Apellido contra demandada, por objeto")}
            maxLength={300}
            className={CAMPO}
          />
        </label>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
          Tribunal
          <input
            value={tribunal}
            onChange={(e) => setTribunal(e.target.value)}
            placeholder={segun("Corte Suprema de Justicia de Tucumán, Sala Laboral", "Sala de lo Civil, Corte Suprema de Justicia")}
            maxLength={160}
            className={CAMPO}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
          Fecha
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={CAMPO} />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
        Sumario
        <textarea value={sumario} onChange={(e) => setSumario(e.target.value)} rows={3} maxLength={2000} placeholder="La doctrina del fallo, en dos o tres oraciones." className={cx(CAMPO, "resize-y")} />
      </label>
      <label className="flex flex-col gap-1 text-[12.5px] text-niebla">
        Fuente <span className="text-niebla/70">(opcional)</span>
        <input value={fuente} onChange={(e) => setFuente(e.target.value)} placeholder="https://…" maxLength={300} className={CAMPO} />
      </label>
      <div className="flex flex-col gap-1.5">
        <p className="text-[12.5px] text-niebla">{mayuscula(V.fuero)}</p>
        <div className="flex flex-wrap gap-2">
          {FUEROS_LISTA.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={fueros.includes(f)}
              onClick={() => setFueros((xs) => alternar(xs, f))}
              className={cx("flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px]", fueros.includes(f) ? "border-celeste/70 bg-celeste/10" : "border-linea text-niebla hover:text-papel")}
            >
              <Solapa fuero={f} /> {FUEROS[f].nombre}
            </button>
          ))}
        </div>
      </div>
      {fueros.length > 0 && (
        <>
          <div className="flex flex-col gap-1.5">
            <p className="text-[12.5px] text-niebla">Normas con las que se vincula (lo asocian a los casos que las usan)</p>
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {normasPosibles.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  aria-pressed={normas.includes(n.id)}
                  onClick={() => setNormas((xs) => alternar(xs, n.id))}
                  className={cx("rounded-md border px-2 py-1 text-[12px]", normas.includes(n.id) ? "border-celeste/70 bg-celeste/10 text-papel" : "border-linea text-niebla hover:text-papel")}
                >
                  {etiquetaNorma(n)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="text-[12.5px] text-niebla">Asignarlo además a casos concretos</p>
            <div className="flex flex-wrap gap-1.5">
              {casosPosibles.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={casos.includes(c.id)}
                  onClick={() => setCasos((xs) => alternar(xs, c.id))}
                  className={cx("rounded-md border px-2 py-1 text-[12px]", casos.includes(c.id) ? "border-celeste/70 bg-celeste/10 text-papel" : "border-linea text-niebla hover:text-papel")}
                >
                  {c.titulo}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      <div className="flex gap-2">
        <Boton type="submit" disabled={!listo}>
          {inicial ? "Guardar cambios" : "Agregar fallo"}
        </Boton>
        <Boton type="button" variante="fantasma" onClick={onCancelar}>
          Cancelar
        </Boton>
      </div>
    </form>
  );
}
