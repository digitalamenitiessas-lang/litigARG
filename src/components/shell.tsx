"use client";

import { BookOpen, Briefcase, CloudOff, Flame, FolderOpen, Info, Landmark, Swords, TrendingUp, UserRound, Volume2, VolumeX, X, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { iniciarCuenta, useCuenta } from "@/lib/cuenta";
import { nivelDe, rachaVigente, rangoDe } from "@/lib/gamificacion";
import { useHidratado, useSonido } from "@/lib/hooks";
import { segun } from "@/lib/edicion";
import { institucion } from "@/lib/institucion";
import { PRODUCTO } from "@/lib/producto";
import { useStore } from "@/lib/store";
import { cuentasDisponibles } from "@/lib/supabase";
import { LitigIA } from "./litigia";
import { BarraProgreso, cx } from "./ui";

const NAV = [
  { href: "/", nombre: "Despacho", corto: "Despacho", icono: Briefcase },
  { href: "/casos", nombre: "Casos", corto: "Casos", icono: FolderOpen },
  { href: "/entrenamiento", nombre: "Entrenamiento", corto: "Entrenar", icono: Zap },
  { href: "/rivales", nombre: "Rivales", corto: "Rivales", icono: Swords },
  { href: "/progreso", nombre: "Progreso", corto: "Progreso", icono: TrendingUp },
];
const NAV_DOCENTE = { href: "/catedra", nombre: "Cátedra", corto: "Cátedra", icono: Landmark };

export function Logo({ className, emblema = false }: { className?: string; emblema?: boolean }) {
  const marca = (
    <span className={cx("titular text-[20px] font-black text-papel", className)}>
      {PRODUCTO.raiz}<span className="text-celeste">{PRODUCTO.sufijo}</span>
    </span>
  );
  if (!emblema || !institucion) return marca;
  return (
    <span className="inline-flex items-center gap-2.5">
      <Emblema alto={32} alt={institucion.sigla} />
      {marca}
    </span>
  );
}

/** Escudo de la institución, al alto pedido (el archivo mide 310 × 327). */
function Emblema({ alto, alt = "" }: { alto: number; alt?: string }) {
  if (!institucion) return null;
  return <Image src={institucion.emblema} alt={alt} width={Math.round((alto * 310) / 327)} height={alto} loading="eager" className="shrink-0" />;
}

/** Membrete de la edición institucional: el escudo y el nombre de la universidad, arriba de la marca del simulador. */
export function Membrete({ grande = false }: { grande?: boolean }) {
  if (!institucion) return null;
  return (
    <span className="flex items-center gap-3">
      <Emblema alto={grande ? 72 : 44} />
      <span className={cx("font-semibold leading-snug text-balance text-celeste", grande ? "max-w-[18rem] text-[17px]" : "text-[11.5px]")}>{institucion.nombre}</span>
    </span>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hidratado = useHidratado();
  const perfil = useStore((s) => s.perfil);
  const asegurarMisiones = useStore((s) => s.asegurarMisiones);
  const nav = perfil?.nivel === "docente" ? [...NAV, NAV_DOCENTE] : NAV;
  // Sin perfil solo se puede crear uno o entrar con una cuenta que ya lo tiene.
  const sinPerfilPermitido = pathname.startsWith("/bienvenida") || pathname.startsWith("/cuenta");
  const inmersivo = ["/sala", "/bienvenida", "/tutorial", "/diagnostico"].some((r) => pathname.startsWith(r)) || (!perfil && sinPerfilPermitido);

  useEffect(() => {
    if (!hidratado) return;
    if (!perfil && !sinPerfilPermitido) router.replace("/bienvenida");
    else asegurarMisiones();
  }, [hidratado, perfil, sinPerfilPermitido, router, asegurarMisiones]);

  // La cuenta arranca cuando los datos locales ya están cargados.
  useEffect(() => (hidratado ? iniciarCuenta() : undefined), [hidratado]);

  if (!hidratado || (!perfil && !sinPerfilPermitido)) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="flex animate-latido flex-col items-center gap-4">
          <Emblema alto={64} />
          <Logo className="text-2xl" />
        </div>
      </div>
    );
  }

  if (inmersivo) {
    return (
      <>
        {children}
        <Notificaciones arriba />
        <Suspense fallback={null}>
          <LitigIA />
        </Suspense>
      </>
    );
  }

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-linea/50 bg-tinta-hondo px-4 py-6 lg:flex print:hidden">
        <Link href="/" className="px-2">
          <Membrete />
          <span className={cx("block", institucion && "mt-4 border-t border-linea/70 pt-3.5")}>
            <Logo />
            <span className="mt-0.5 block text-[11.5px] text-niebla">Simulador de litigación oral</span>
          </span>
        </Link>
        <nav className="mt-9 flex flex-col gap-0.5" aria-label="Principal">
          {nav.map((item) => {
            const activo = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icono = item.icono;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activo ? "page" : undefined}
                className={cx(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  activo ? "bg-pizarra-claro/70 font-semibold text-papel" : "text-niebla hover:bg-pizarra/70 hover:text-papel",
                )}
              >
                {activo && <span className="absolute inset-y-2 -left-4 w-[3px] rounded-r bg-celeste" aria-hidden />}
                <Icono size={17} strokeWidth={activo ? 2.2 : 1.8} className={activo ? "text-celeste" : undefined} />
                {item.nombre}
              </Link>
            );
          })}
        </nav>
        <div className="mt-4 flex flex-col gap-0.5">
          <Link
            href="/guia"
            aria-current={pathname.startsWith("/guia") ? "page" : undefined}
            className={cx(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] transition-colors hover:bg-pizarra/70 hover:text-papel",
              pathname.startsWith("/guia") ? "font-semibold text-papel" : "text-niebla",
            )}
          >
            <BookOpen size={14} className="shrink-0" /> Guía del litigante
          </Link>
          {/* La cátedra no figura en el menú de un estudiante: este acceso discreto evita tener que saber la dirección. */}
          {perfil?.nivel !== "docente" && (
            <Link href="/catedra" className="flex items-center gap-2 rounded-lg px-3 py-2 text-[12.5px] text-niebla transition-colors hover:bg-pizarra/70 hover:text-papel">
              <Landmark size={14} className="shrink-0" /> ¿Sos docente? Abrí la cátedra
            </Link>
          )}
        </div>
        <div className="mt-auto">
          <MatriculaMini />
          <EnlaceCuenta />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0 print:pb-0">
        <header className="flex items-center justify-between border-b border-linea/50 bg-tinta-hondo px-5 py-3 lg:hidden print:hidden">
          <Logo emblema />
          <div className="flex items-center gap-1">
            <BotonCuenta />
            <ControlesSonido />
          </div>
        </header>
        {perfil?.ejemplo && <AvisoEjemplo nombre={perfil.nombre} />}
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 lg:px-10 lg:py-10 print:max-w-none print:p-0">{children}</main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-linea/70 bg-tinta-hondo/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden print:hidden"
        aria-label="Principal"
      >
        {nav.map((item) => {
          const activo = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icono = item.icono;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={activo ? "page" : undefined}
              className={cx("relative flex min-w-[3.25rem] flex-col items-center gap-0.5 px-1 py-1.5 text-[11px]", activo ? "font-semibold text-papel" : "text-niebla")}
            >
              {activo && <span className="absolute -top-1.5 h-[3px] w-6 rounded-b bg-celeste" aria-hidden />}
              <Icono size={19} className={activo ? "text-celeste" : undefined} />
              {nav.length > 5 ? item.corto : item.nombre}
            </Link>
          );
        })}
      </nav>
      <Notificaciones />
      <Suspense fallback={null}>
        <LitigIA />
      </Suspense>
    </div>
  );
}

/** Mientras se mira el perfil de ejemplo: qué es y cómo dejarlo para empezar uno propio. */
function AvisoEjemplo({ nombre }: { nombre: string }) {
  const router = useRouter();
  const reiniciar = useStore((s) => s.reiniciar);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-violeta/30 bg-violeta/[0.06] px-5 py-2.5 text-[13.5px] leading-snug lg:px-10 print:hidden">
      <Info size={16} className="shrink-0 text-violeta" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">Perfil de ejemplo.</span> {nombre} es una estudiante ficticia con tres audiencias jugadas: recorré su progreso y sus informes.
      </p>
      <button
        type="button"
        onClick={() => {
          reiniciar();
          router.replace("/bienvenida");
        }}
        className="shrink-0 rounded-lg border border-linea bg-pizarra px-3 py-1.5 text-[13px] font-semibold transition-colors hover:bg-pizarra-claro"
      >
        Crear mi perfil
      </button>
    </div>
  );
}

function ControlesSonido() {
  const ajustes = useStore((s) => s.ajustes);
  const setAjustes = useStore((s) => s.setAjustes);
  return (
    <button
      onClick={() => setAjustes({ sonido: !ajustes.sonido })}
      className="-mr-2 -mt-1 rounded-lg p-2.5 text-niebla hover:bg-pizarra-claro hover:text-papel lg:-mr-1 lg:p-1.5"
      aria-label={ajustes.sonido ? "Silenciar efectos" : "Activar efectos de sonido"}
      title={ajustes.sonido ? "Silenciar efectos" : "Activar efectos de sonido"}
    >
      {ajustes.sonido ? <Volume2 size={17} /> : <VolumeX size={17} />}
    </button>
  );
}

/** Acceso a la cuenta en el celular: la silueta se tacha si el progreso solo está en este navegador. */
function BotonCuenta() {
  const usuario = useCuenta((s) => s.usuario);
  const sync = useCuenta((s) => s.sync);
  if (!cuentasDisponibles) return null;
  const etiqueta = usuario ? `Cuenta: ${usuario.email}` : "Entrar o crear una cuenta";
  return (
    <Link href="/cuenta" className="relative -mt-1 rounded-lg p-2.5 text-niebla hover:bg-pizarra-claro hover:text-papel" aria-label={etiqueta} title={etiqueta}>
      {usuario ? <UserRound size={17} className="text-celeste" /> : <UserRound size={17} />}
      {usuario && sync === "error" && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-sello" aria-hidden />}
    </Link>
  );
}

/** Debajo de la matrícula: con quién está la sesión, o la invitación a guardar el progreso. */
function EnlaceCuenta() {
  const usuario = useCuenta((s) => s.usuario);
  const sync = useCuenta((s) => s.sync);
  if (!cuentasDisponibles) return null;
  return (
    <Link
      href="/cuenta"
      className="mt-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-niebla transition-colors hover:bg-pizarra/70 hover:text-papel"
    >
      {usuario ? (
        <>
          <UserRound size={14} className="shrink-0 text-celeste" />
          <span className="min-w-0 truncate">{usuario.email}</span>
          {sync === "error" && <span className="ml-auto shrink-0 text-sello-claro">sin guardar</span>}
        </>
      ) : (
        <>
          <CloudOff size={14} className="shrink-0" />
          <span>Guardá tu progreso en una cuenta</span>
        </>
      )}
    </Link>
  );
}

/** Credencial del litigante. LitigARG: tomo (nivel) y folio (puntaje), como en el Colegio de Abogados. LitigaSV: nivel y puntaje, con la franja de la institución. */
function MatriculaMini() {
  const xp = useStore((s) => s.xp);
  const elo = useStore((s) => s.elo);
  const racha = rachaVigente(useStore((s) => s.racha));
  const perfil = useStore((s) => s.perfil);
  const n = nivelDe(xp);
  return (
    <div className="overflow-hidden rounded-xl border border-linea/70 bg-pizarra/70">
      <div className="flex h-[3px]" aria-hidden>
        <span className="flex-1 bg-celeste" />
        <span className="flex-1 bg-oro" />
        <span className="flex-1 bg-celeste" />
      </div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold leading-tight">{perfil?.nombre}</p>
            <p className="mt-0.5 text-[11.5px] text-niebla">{perfil?.nivel === "docente" ? "Docente" : rangoDe(n.nivel)}</p>
          </div>
          <ControlesSonido />
        </div>
        <p className="mt-2 font-maquina text-[11px] text-niebla" title={segun(`Tomo: tu nivel (${n.nivel}). Folio: tu puntaje de litigante (${elo}).`, `Nivel ${n.nivel}. Puntaje de litigante: ${elo}.`)}>
          {segun(`T° ${n.nivel} F° ${elo}`, `Nivel ${n.nivel} · ${elo} pts`)}
        </p>
        <BarraProgreso valor={n.progreso * 100} color="var(--color-sol)" className="mt-2" alto={4} />
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-niebla">
          <span className="tabular">
            {xp - n.desde}/{n.hasta - n.desde} XP
          </span>
          {racha > 0 && (
            <span className="flex items-center gap-1 text-sol">
              <Flame size={12} /> {racha} {racha === 1 ? "día" : "días"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/** Avisos de logros y niveles. En la sala van arriba en el celular para no tapar el cuadro de escritura. */
function Notificaciones({ arriba = false }: { arriba?: boolean }) {
  const notificaciones = useStore((s) => s.notificaciones);
  const descartar = useStore((s) => s.descartarNotificacion);
  const sonar = useSonido();

  useEffect(() => {
    const ultima = notificaciones[notificaciones.length - 1];
    if (!ultima) return;
    if (ultima.tipo === "nivel") sonar("nivel");
    else if (ultima.tipo === "logro" || ultima.tipo === "mision") sonar("acierto");
    const t = setTimeout(() => descartar(ultima.id), 5000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notificaciones.length]);

  return (
    <div
      className={cx(
        "pointer-events-none fixed right-4 z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-2 lg:top-auto print:hidden",
        // Abajo a la derecha está el botón de LitigIA: los avisos van por encima.
        arriba ? "top-[max(0.75rem,env(safe-area-inset-top))] lg:bottom-6" : "bottom-[calc(9rem+env(safe-area-inset-bottom))] lg:bottom-24",
      )}
      aria-live="polite"
    >
      <AnimatePresence>
        {notificaciones.map((n) => (
          <motion.div
            key={n.id}
            layout
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            className={cx(
              "pointer-events-auto flex items-start gap-3 rounded-xl border p-3 shadow-2xl backdrop-blur",
              n.tipo === "nivel" ? "border-sol/60 bg-tinta-hondo/95" : n.tipo === "logro" ? "border-violeta/50 bg-tinta-hondo/95" : "border-linea bg-pizarra/95",
            )}
          >
            <div className="min-w-0 flex-1">
              <p className={cx("text-sm font-semibold", n.tipo === "nivel" ? "text-sol" : n.tipo === "logro" ? "text-violeta-claro" : "text-papel")}>
                {n.tipo === "logro" ? `Logro: ${n.titulo}` : n.titulo}
              </p>
              {n.texto && <p className="mt-0.5 text-xs text-niebla">{n.texto}</p>}
            </div>
            <button onClick={() => descartar(n.id)} className="tactil -m-1 p-1 text-niebla hover:text-papel" aria-label="Cerrar aviso">
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
