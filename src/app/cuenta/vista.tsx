"use client";

import { ArrowLeft, Check, CloudOff, Eye, EyeOff, Landmark, LoaderCircle, LogOut, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { CAMPO } from "@/components/catedra/controles";
import { Logo } from "@/components/shell";
import { Boton, BotonLink, Cargando, Chip, Encabezado, cx } from "@/components/ui";
import { useCatedra } from "@/lib/catedra";
import {
  crearCuenta,
  elegirCurso,
  entrar,
  guardarAhora,
  inscribirse,
  resolverConflicto,
  resumenDe,
  salir,
  salirDelCurso,
  useCuenta,
} from "@/lib/cuenta";
import { nivelDe } from "@/lib/gamificacion";
import { useStore } from "@/lib/store";
import { cuentasDisponibles } from "@/lib/supabase";

const BAJADA = "Tu progreso queda guardado en la cuenta y lo retomás desde cualquier dispositivo. Con el código de tu docente, practicás con las reglas de su curso.";

export default function Cuenta() {
  const perfil = useStore((s) => s.perfil);
  if (perfil) {
    return (
      <div className="flex max-w-2xl flex-col gap-8">
        <Encabezado titulo="Cuenta" bajada={BAJADA} />
        <Contenido />
      </div>
    );
  }
  // Sin perfil la página se ve sola, como la bienvenida.
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 px-6 py-10">
      <div className="flex items-center justify-between">
        <Logo />
        <Link href="/bienvenida" className="tactil flex items-center gap-1.5 text-[13px] text-niebla hover:text-papel">
          <ArrowLeft size={14} /> Empezar sin cuenta
        </Link>
      </div>
      <div className="my-auto flex flex-col gap-8">
        <Encabezado titulo="Entrar" bajada="Si ya practicaste con una cuenta, entrá y seguís donde dejaste." />
        <Contenido />
      </div>
    </div>
  );
}

function Contenido() {
  const listo = useCuenta((s) => s.listo);
  const usuario = useCuenta((s) => s.usuario);
  const conflicto = useCuenta((s) => s.conflicto);
  if (!cuentasDisponibles) {
    return (
      <p className="flex items-start gap-2.5 rounded-lg border border-linea/70 bg-pizarra/50 px-4 py-3 text-[14px] leading-relaxed">
        <CloudOff size={16} className="mt-0.5 shrink-0 text-niebla" />
        Las cuentas todavía no están activadas en este servidor. Tu progreso se guarda en este navegador.
      </p>
    );
  }
  if (!listo) return <Cargando texto="Buscando tu sesión" />;
  if (!usuario) return <Acceso />;
  if (conflicto) return <ElegirProgreso />;
  return <Sesion />;
}

/* ---------------------------------------------------------------- entrar o crear */

function Acceso() {
  const perfil = useStore((s) => s.perfil);
  const [modo, setModo] = useState<"entrar" | "crear">(perfil ? "crear" : "entrar");
  const [nombre, setNombre] = useState(perfil?.nombre ?? "");
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [ver, setVer] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setAviso(null);
    setOcupado(true);
    if (modo === "entrar") {
      setError(await entrar(email, contrasena));
    } else {
      const r = await crearCuenta(nombre, email, contrasena);
      setError(r.error);
      if (r.confirmar) setAviso(`Te mandamos un correo a ${email.trim()} para confirmar la cuenta. Después entrá con tu contraseña.`);
    }
    setOcupado(false);
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <div className="flex rounded-lg border border-linea bg-tinta-hondo/60 p-1" role="group" aria-label="Qué querés hacer">
        {(
          [
            ["crear", "Crear cuenta"],
            ["entrar", "Ya tengo cuenta"],
          ] as const
        ).map(([id, texto]) => (
          <button
            key={id}
            type="button"
            aria-pressed={modo === id}
            onClick={() => {
              setModo(id);
              setError(null);
            }}
            className={cx("flex-1 rounded-md px-3 py-2 text-[13.5px] transition-colors", modo === id ? "bg-pizarra-claro font-semibold text-papel" : "text-niebla hover:text-papel")}
          >
            {texto}
          </button>
        ))}
      </div>

      {modo === "crear" && (
        <Campo etiqueta="Nombre" id="nombre">
          <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} autoComplete="name" required className={CAMPO} />
        </Campo>
      )}
      <Campo etiqueta="Correo" id="email">
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required className={CAMPO} />
      </Campo>
      <Campo etiqueta="Contraseña" id="contrasena" nota={modo === "crear" ? "Al menos 8 caracteres." : undefined}>
        <div className="relative">
          <input
            id="contrasena"
            type={ver ? "text" : "password"}
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            minLength={modo === "crear" ? 8 : undefined}
            autoComplete={modo === "crear" ? "new-password" : "current-password"}
            required
            className={cx(CAMPO, "pr-11")}
          />
          <button
            type="button"
            onClick={() => setVer(!ver)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-niebla hover:text-papel"
            aria-label={ver ? "Ocultar la contraseña" : "Mostrar la contraseña"}
          >
            {ver ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </Campo>

      {error && (
        <p role="alert" className="rounded-lg border border-sello/40 bg-sello/10 px-3.5 py-2.5 text-[13.5px] text-sello-claro">
          {error}
        </p>
      )}
      {aviso && (
        <p role="status" className="rounded-lg border border-celeste/40 bg-celeste/10 px-3.5 py-2.5 text-[13.5px] text-celeste-claro">
          {aviso}
        </p>
      )}

      <Boton type="submit" disabled={ocupado} className="py-3">
        {ocupado && <LoaderCircle size={16} className="animate-spin" />}
        {modo === "crear" ? "Crear la cuenta" : "Entrar"}
      </Boton>
      {modo === "crear" && perfil && (
        <p className="text-[13px] leading-relaxed text-niebla">Tu progreso de este navegador (nivel, audiencias, logros y cátedra) pasa a la cuenta.</p>
      )}
    </form>
  );
}

function Campo({ etiqueta, id, nota, children }: { etiqueta: string; id: string; nota?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] text-niebla">
        {etiqueta}
      </label>
      {children}
      {nota && <p className="text-[12px] text-niebla">{nota}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- conflicto */

function ElegirProgreso() {
  const conflicto = useCuenta((s) => s.conflicto)!;
  const estado = useStore();
  const [ocupado, setOcupado] = useState(false);
  const local = resumenDe(estado as unknown as Record<string, unknown>);
  const nube = resumenDe(conflicto.servidor.app);

  const elegir = async (conservar: "cuenta" | "navegador") => {
    if (conservar === "navegador" && !window.confirm("El progreso guardado en la cuenta se reemplaza por el de este navegador. ¿Continuar?")) return;
    setOcupado(true);
    await resolverConflicto(conservar);
    setOcupado(false);
  };

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-[17px] font-semibold">¿Con qué progreso seguís?</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-niebla">
          Este navegador tiene progreso sin cuenta y tu cuenta ya tenía otro guardado. Elegí uno: el otro se descarta.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TarjetaProgreso titulo="El de tu cuenta" r={nube} />
        <TarjetaProgreso titulo="El de este navegador" r={local} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Boton disabled={ocupado} onClick={() => elegir("cuenta")}>
          Seguir con el de la cuenta
        </Boton>
        <Boton variante="secundario" disabled={ocupado} onClick={() => elegir("navegador")}>
          Seguir con el de este navegador
        </Boton>
      </div>
    </section>
  );
}

function TarjetaProgreso({ titulo, r }: { titulo: string; r: ReturnType<typeof resumenDe> }) {
  return (
    <div className="rounded-xl border border-linea/70 bg-pizarra/55 p-4">
      <p className="text-[12.5px] text-niebla">{titulo}</p>
      <p className="mt-1 truncate font-semibold">{r.nombre || "Sin nombre"}</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-[12px] text-niebla">
        <div>
          <dt>Nivel</dt>
          <dd className="cifra text-[22px] font-bold text-papel">{nivelDe(r.xp).nivel}</dd>
        </div>
        <div>
          <dt>Audiencias</dt>
          <dd className="cifra text-[22px] font-bold text-papel">{r.audiencias}</dd>
        </div>
        <div>
          <dt>Última</dt>
          <dd className="mt-1.5 text-[13px] text-papel">{r.ultima ? fecha(r.ultima) : "—"}</dd>
        </div>
      </dl>
    </div>
  );
}

/* ---------------------------------------------------------------- con sesión */

function Sesion() {
  const router = useRouter();
  const usuario = useCuenta((s) => s.usuario)!;
  const perfil = useStore((s) => s.perfil);
  const [saliendo, setSaliendo] = useState(false);
  const [errorSalida, setErrorSalida] = useState<string | null>(null);

  const cerrar = async (forzar = false) => {
    if (!forzar && !window.confirm("Se cierra la sesión y se borran los datos de este navegador. Tu progreso queda guardado en la cuenta.")) return;
    setSaliendo(true);
    const error = await salir(forzar);
    setSaliendo(false);
    setErrorSalida(error);
    if (!error) router.replace("/bienvenida");
  };

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-linea/60 pb-2.5">
          <h2 className="text-[15px] font-semibold">{perfil?.nombre || usuario.nombre || "Tu cuenta"}</h2>
          <span className="min-w-0 truncate text-[13px] text-niebla">{usuario.email}</span>
        </div>
        <EstadoGuardado />
        {!perfil && (
          <div className="mt-2 flex flex-col gap-3 rounded-xl border border-celeste/30 bg-celeste/[0.06] p-4">
            <p className="text-[14px] leading-relaxed">Tu cuenta todavía no tiene un perfil de litigante. Armalo en un minuto y queda guardado acá.</p>
            <div>
              <BotonLink href="/bienvenida">Crear mi perfil</BotonLink>
            </div>
          </div>
        )}
      </section>

      {perfil && <Cursos />}

      <section className="flex flex-col gap-2 border-t border-linea/60 pt-5">
        {errorSalida && (
          <div role="alert" className="mb-2 flex flex-col gap-2 rounded-lg border border-sello/40 bg-sello/10 px-3.5 py-3 text-[13.5px] text-sello-claro">
            {errorSalida}
            <button type="button" onClick={() => cerrar(true)} className="self-start text-[13px] font-semibold underline underline-offset-2">
              Cerrar igual y perder lo no guardado
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => cerrar()}
          disabled={saliendo}
          className="tactil flex items-center gap-2 self-start text-[13px] text-niebla hover:text-sello-claro disabled:opacity-50"
        >
          <LogOut size={14} /> Cerrar sesión en este dispositivo
        </button>
      </section>
    </div>
  );
}

function EstadoGuardado() {
  const sync = useCuenta((s) => s.sync);
  const sincronizado = useCuenta((s) => s.sincronizado);
  const [reintentando, setReintentando] = useState(false);
  if (sync === "guardando")
    return (
      <p className="flex items-center gap-2 text-[13.5px] text-niebla">
        <LoaderCircle size={14} className="animate-spin" /> Guardando en la cuenta…
      </p>
    );
  if (sync === "error")
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-sello-claro">
        <span className="flex items-center gap-2">
          <CloudOff size={14} /> No se pudo guardar. Tu progreso sigue en este navegador.
        </span>
        <button
          type="button"
          disabled={reintentando}
          onClick={async () => {
            setReintentando(true);
            await guardarAhora();
            setReintentando(false);
          }}
          className="tactil flex items-center gap-1.5 font-semibold text-papel"
        >
          <RefreshCw size={13} className={reintentando ? "animate-spin" : undefined} /> Reintentar
        </button>
      </div>
    );
  return (
    <p className="flex items-center gap-2 text-[13.5px] text-niebla">
      <Check size={14} className="text-ruda" /> Progreso guardado en la cuenta{sincronizado ? ` · ${fecha(sincronizado, true)}` : ""}
    </p>
  );
}

/* ---------------------------------------------------------------- cursos del estudiante */

function Cursos() {
  const inscriptos = useCuenta((s) => s.inscriptos);
  const dictados = useCuenta((s) => s.dictados);
  const activo = useCatedra((s) => s.cursoAlumno?.id ?? null);
  const catedraPropia = useCatedra((s) => s.ajustes !== null);
  const docente = useStore((s) => s.perfil?.nivel === "docente");
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const anotarse = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setError(await inscribirse(codigo));
    setOcupado(false);
    setCodigo("");
  };

  return (
    <section className="flex flex-col gap-4">
      <header className="border-b border-linea/60 pb-2.5">
        <h2 className="text-[15px] font-semibold">Curso</h2>
        <p className="mt-0.5 max-w-[68ch] text-[13px] leading-relaxed text-niebla">
          Con el código de tu docente practicás con las reglas de su curso: objeciones, contrapartes, normas y casos. Tus resultados le llegan a tu docente.
        </p>
      </header>

      {catedraPropia && (
        <p className="text-[13px] leading-relaxed text-niebla">
          Mientras tengas una cátedra abierta en este navegador, en tus audiencias rigen los ajustes de tu cátedra.
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {inscriptos.map((c) => (
          <FilaCurso key={c.id} nombre={c.nombre} activo={activo === c.id} detalle={c.publicado ? `Reglas publicadas el ${fecha(c.publicado)}` : "Sin reglas propias todavía: rige la base"}
            onUsar={() => elegirCurso(c.id)}
            onSalir={async () => {
              if (!window.confirm(`¿Salir de "${c.nombre}"? Tu docente deja de ver tus resultados nuevos.`)) return;
              setError(await salirDelCurso(c.id));
            }}
          />
        ))}
        {inscriptos.length > 0 && <FilaCurso nombre="Sin curso" detalle="Las reglas de base del simulador" activo={activo === null} onUsar={() => elegirCurso(null)} />}
      </ul>

      <form onSubmit={anotarse} className="flex flex-col gap-2">
        <label htmlFor="codigo" className="text-[13px] text-niebla">
          {inscriptos.length ? "Inscribirme en otro curso" : "Código del curso"}
        </label>
        <div className="flex gap-2">
          <input
            id="codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
            placeholder="K7M2QP"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className={cx(CAMPO, "max-w-[12rem] font-maquina text-[17px] uppercase tracking-[0.3em] placeholder:tracking-[0.3em]")}
          />
          <Boton type="submit" variante="secundario" disabled={codigo.length !== 6 || ocupado}>
            {ocupado && <LoaderCircle size={15} className="animate-spin" />}
            Inscribirme
          </Boton>
        </div>
        {error && (
          <p role="alert" className="text-[13px] text-sello-claro">
            {error}
          </p>
        )}
      </form>

      {(docente || dictados.length > 0) && (
        <div className="mt-2 flex flex-col gap-2 rounded-xl border border-violeta/30 bg-violeta/[0.06] p-4 text-[13.5px]">
          <p className="flex items-center gap-2 font-semibold text-violeta-claro">
            <Landmark size={15} /> Cursos que dictás
          </p>
          {dictados.length ? (
            <ul className="flex flex-col gap-1">
              {dictados.map((c) => (
                <li key={c.id} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate">{c.nombre}</span>
                  <span className="shrink-0 font-maquina tracking-[0.2em] text-niebla">{c.codigo}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-niebla">Todavía no abriste ninguno.</p>
          )}
          <Link href="/catedra" className="tactil self-start font-semibold text-papel underline underline-offset-2">
            Manejarlos desde Cátedra
          </Link>
        </div>
      )}
    </section>
  );
}

function FilaCurso({ nombre, detalle, activo, onUsar, onSalir }: { nombre: string; detalle: string; activo: boolean; onUsar: () => void; onSalir?: () => void }) {
  return (
    <li className={cx("flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3", activo ? "border-violeta/50 bg-violeta/[0.07]" : "border-linea/70 bg-pizarra/40")}>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{nombre}</p>
        <p className="text-[12.5px] text-niebla">{detalle}</p>
      </div>
      <div className="flex items-center gap-3">
        {activo ? (
          <Chip tono="violeta">Rigen estas reglas</Chip>
        ) : (
          <button type="button" onClick={onUsar} className="tactil text-[13px] font-semibold text-celeste hover:text-celeste-claro">
            Practicar con estas reglas
          </button>
        )}
        {onSalir && (
          <button type="button" onClick={onSalir} className="tactil text-[12.5px] text-niebla hover:text-sello-claro">
            Salir
          </button>
        )}
      </div>
    </li>
  );
}

function fecha(ms: number, conHora = false): string {
  const d = new Date(ms);
  const dia = d.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
  return conHora ? `${dia}, ${d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}` : dia;
}
