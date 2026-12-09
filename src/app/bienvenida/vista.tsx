"use client";

import { ArrowLeft, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo, Membrete } from "@/components/shell";
import { Boton, Sello, Solapa, cx } from "@/components/ui";
import { V, segun } from "@/lib/edicion";
import { institucion } from "@/lib/institucion";
import { JURISDICCION } from "@/lib/producto";
import { useStore, type NivelInicial } from "@/lib/store";
import { cuentasDisponibles } from "@/lib/supabase";
import type { Fuero } from "@/lib/types";

const NIVELES: { id: NivelInicial; titulo: string; detalle: string }[] = [
  { id: "inicial", titulo: "Recién empiezo", detalle: "Nunca hice una audiencia simulada. Quiero que me guíen paso a paso." },
  { id: "intermedio", titulo: "Cursé práctica procesal", detalle: "Conozco las etapas, pero me falta soltura para interrogar y alegar." },
  { id: "avanzado", titulo: "Ya litigo o estoy por recibirme", detalle: "Quiero rivales exigentes y sin ayudas en pantalla." },
  { id: "docente", titulo: "Soy docente", detalle: "Quiero probar casos y generar nuevos para mis cursos." },
];

const FUEROS: { id: Fuero; titulo: string; detalle: string }[] = [
  { id: "laboral", titulo: "Laboral", detalle: segun("Despidos, registración, justa causa.", "Despidos, salario real, causas de terminación.") },
  { id: "civil", titulo: "Civil", detalle: "Daños, tránsito, consumo." },
  { id: "penal", titulo: "Penal", detalle: segun("Juicio oral: identificación, legítima defensa.", "Vista pública y jurado: identificación, legítima defensa.") },
];

export default function Bienvenida() {
  const router = useRouter();
  const crearPerfil = useStore((s) => s.crearPerfil);
  const cargarEjemplo = useStore((s) => s.cargarEjemplo);
  const [preparando, setPreparando] = useState(false);
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState("");
  const [nivel, setNivel] = useState<NivelInicial | null>(null);
  const [fueros, setFueros] = useState<Fuero[]>(["laboral", "civil", "penal"]);

  const terminar = () => {
    if (!nivel) return;
    crearPerfil({ nombre: nombre.trim(), nivel, fueros });
    // Quien empieza va directo al tutorial jugable; el resto, al despacho.
    router.replace(nivel === "avanzado" || nivel === "docente" ? "/" : "/tutorial");
  };

  const verEjemplo = async () => {
    setPreparando(true);
    await cargarEjemplo();
    router.replace("/");
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden border-r border-linea/50 bg-tinta-hondo p-12 lg:flex lg:flex-col">
        {institucion ? (
          <div>
            <Membrete grande />
            <Logo className="mt-6 block text-2xl" />
          </div>
        ) : (
          <Logo className="text-2xl" />
        )}
        <div className="mt-auto max-w-xl">
          <h1 className="titular text-[64px] xl:text-[76px]">Litigá antes de litigar.</h1>
          <p className="mt-6 max-w-md text-[17px] leading-relaxed text-niebla">
            Audiencias orales del {JURISDICCION.derecho} contra abogados simulados que estudian cómo preguntás, cómo objetás y cómo alegás. Cada audiencia te deja una devolución concreta y un rival un poco más difícil.
          </p>
        </div>
        <ActaMuestra />
      </section>

      <section className="flex flex-col px-6 py-10 sm:px-12">
        <div className="flex items-center justify-between lg:hidden">
          <Logo emblema />
        </div>
        <div className="mx-auto my-auto w-full max-w-md">
          <div className="mb-8 flex gap-1.5" aria-label={`Paso ${paso + 1} de 3`}>
            {[0, 1, 2].map((i) => (
              <div key={i} className={cx("h-1 flex-1 rounded-full transition-colors duration-300", i <= paso ? "bg-celeste" : "bg-linea")} />
            ))}
          </div>
          <AnimatePresence mode="wait">
            {paso === 0 && (
              <motion.form
                key="p0"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (nombre.trim()) setPaso(1);
                }}
              >
                <h2 className="titular text-[34px]">¿Cómo te llamamos?</h2>
                <p className="mt-2 text-niebla">El tribunal y tus rivales se van a dirigir a vos por este nombre.</p>
                <label htmlFor="nombre" className="mt-8 block text-sm text-niebla">
                  Nombre
                </label>
                <input
                  id="nombre"
                  autoFocus
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  maxLength={40}
                  className="mt-2 w-full rounded-lg border border-linea bg-pizarra px-4 py-3 text-lg outline-none transition-[border-color,box-shadow] focus:border-celeste focus:shadow-[0_0_0_4px_rgb(125_183_232/0.12)]"
                  placeholder="Tu nombre"
                />
                <Boton type="submit" className="mt-6 w-full py-3" disabled={!nombre.trim()}>
                  Continuar
                </Boton>
                {cuentasDisponibles && (
                  <p className="mt-5 text-center text-[14px] text-niebla">
                    ¿Ya practicaste con una cuenta?{" "}
                    <Link href="/cuenta" className="font-semibold text-papel underline underline-offset-2">
                      Entrá
                    </Link>
                  </p>
                )}
                <p className="mt-5 text-center text-[14px] text-niebla">
                  ¿Preferís mirar antes de empezar?{" "}
                  <button type="button" onClick={verEjemplo} disabled={preparando} className="font-semibold text-papel underline underline-offset-2 disabled:opacity-60">
                    {preparando ? "Preparando el ejemplo…" : "Ver una estudiante de ejemplo"}
                  </button>
                </p>
              </motion.form>
            )}

            {paso === 1 && (
              <motion.div key="p1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <h2 className="titular text-[34px]">¿Desde dónde arrancás?</h2>
                <p className="mt-2 text-niebla">Ajusta la ayuda en pantalla y el primer rival. Lo podés cambiar después.</p>
                <div className="mt-8 flex flex-col gap-2.5">
                  {NIVELES.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => setNivel(n.id)}
                      aria-pressed={nivel === n.id}
                      className={cx(
                        "relative rounded-xl border p-4 pr-11 text-left transition-colors",
                        nivel === n.id ? "border-celeste bg-celeste/10 ring-1 ring-celeste" : "border-linea bg-pizarra/60 hover:border-niebla",
                      )}
                    >
                      {/* Opción única: un círculo con tilde, además del color. */}
                      <span
                        aria-hidden
                        className={cx(
                          "absolute top-1/2 right-4 grid size-5 -translate-y-1/2 place-items-center rounded-full",
                          nivel === n.id ? "bg-celeste text-white" : "border border-linea bg-tinta-hondo/60",
                        )}
                      >
                        {nivel === n.id && <Check size={12} strokeWidth={3} />}
                      </span>
                      <p className="font-semibold">{n.titulo}</p>
                      <p className="mt-0.5 text-sm text-niebla">{n.detalle}</p>
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex gap-3">
                  <Boton variante="fantasma" onClick={() => setPaso(0)} aria-label="Volver">
                    <ArrowLeft size={16} />
                  </Boton>
                  <Boton className="flex-1 py-3" disabled={!nivel} onClick={() => setPaso(2)}>
                    Continuar
                  </Boton>
                </div>
              </motion.div>
            )}

            {paso === 2 && (
              <motion.div key="p2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <h2 className="titular text-[34px]">¿Qué {V.fueros} querés practicar?</h2>
                <p className="mt-2 text-niebla">Vamos a priorizar estos casos en tus recomendaciones.</p>
                <div className="mt-8 flex flex-col gap-2.5">
                  {FUEROS.map((f) => {
                    const activo = fueros.includes(f.id);
                    return (
                      <button
                        key={f.id}
                        onClick={() => setFueros(activo ? fueros.filter((x) => x !== f.id) : [...fueros, f.id])}
                        aria-pressed={activo}
                        className={cx(
                          "flex items-center justify-between rounded-xl border p-4 text-left transition-colors",
                          activo ? "border-celeste bg-celeste/10" : "border-linea bg-pizarra/60 hover:border-niebla",
                        )}
                      >
                        <span className="flex items-start gap-3">
                          <Solapa fuero={f.id} className="mt-1.5" />
                          <span>
                            <span className="block font-semibold">{f.titulo}</span>
                            <span className="text-sm text-niebla">{f.detalle}</span>
                          </span>
                        </span>
                        <span className={cx("grid size-5 place-items-center rounded border text-xs", activo ? "border-celeste bg-celeste text-tinta" : "border-linea")}>
                          {activo ? "✓" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-6 flex gap-3">
                  <Boton variante="fantasma" onClick={() => setPaso(1)} aria-label="Volver">
                    <ArrowLeft size={16} />
                  </Boton>
                  <Boton className="flex-1 py-3" disabled={!fueros.length} onClick={terminar}>
                    Entrar a la sala
                  </Boton>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}

/** Un fragmento de acta que se escribe solo y termina con el sello del tribunal. */
function ActaMuestra() {
  const lineas: [string, string, string][] = [
    ["Defensa", "text-[#2f6aa0]", "¿No es cierto que usted vio todo desde su negocio?"],
    ["Fiscalía", "text-[#a8372f]", "Objeción, Señoría. Sugestiva."],
    ["Tribunal", "text-[#5a3db3]", "Ha lugar. Reformule la pregunta."],
  ];
  return (
    <div className="papel cosido relative mt-12 max-w-md rotate-[-1.5deg] rounded-[6px] border-t-[6px] border-[#b8615c] py-5 pr-6 pl-10 font-maquina text-[13px] leading-relaxed shadow-[0_30px_60px_-24px_rgb(20_33_61/0.28)]">
      <p className="flex justify-between text-[11px] text-carbon/75">
        <span>Acta de audiencia</span>
        <span>fs. 1</span>
      </p>
      <div className="mt-2 border-t border-dashed border-carbon/25" />
      <div className="mt-3 flex flex-col gap-1.5">
        {lineas.map(([quien, color, texto], i) => (
          <motion.p key={quien} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.9, duration: 0.35 }} className="text-carbon">
            <span className={cx("font-bold", color)}>{quien}:</span> {texto}
          </motion.p>
        ))}
      </div>
      <span className="absolute -top-4 -right-5">
        <Sello tono="tinta" animar retraso={3.2} rotar={11} className="papel text-[13px]">
          Ha lugar
        </Sello>
      </span>
    </div>
  );
}
