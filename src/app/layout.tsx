import type { Metadata, Viewport } from "next";
import { Archivo, Courier_Prime, Montserrat } from "next/font/google";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import { segun, ES_SV } from "@/lib/edicion";
import { institucion } from "@/lib/institucion";
import { NOMBRE_PRODUCTO } from "@/lib/producto";
import { ruta } from "@/lib/ruta";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

// Títulos de la edición institucional (la letra de la UEES). Sin institución no se usa.
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

const courier = Courier_Prime({
  variable: "--font-courier",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const TITULO = institucion ? `${NOMBRE_PRODUCTO} · ${institucion.sigla} — Simulador de litigación oral` : `${NOMBRE_PRODUCTO} — Simulador de litigación oral`;
const DESCRIPCION = segun(
  "Practicá audiencias orales del derecho argentino contra rivales con inteligencia artificial que aprenden de tu forma de litigar.",
  "Simulador de audiencias orales del derecho salvadoreño: el estudiante litiga casos laborales, civiles y penales contra rivales que se adaptan a su forma de litigar.",
);

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  // LitigaSV lleva la vista previa del enlace (WhatsApp, correo). La dirección pública sale de SITIO_URL, que se fija al compilar
  // (/etc/litigasv/app.env en la VPS); la imagen está en public/og/litigasv.png.
  ...(ES_SV && {
    metadataBase: new URL(process.env.SITIO_URL || "http://localhost:3211"),
    openGraph: {
      type: "website",
      siteName: NOMBRE_PRODUCTO,
      locale: "es_SV",
      title: TITULO,
      description: DESCRIPCION,
      images: [{ url: ruta("/og/litigasv.png"), width: 1200, height: 630, type: "image/png", alt: "LitigaSV, simulador de litigación oral: demostración para la Universidad Evangélica de El Salvador" }],
    },
    twitter: { card: "summary_large_image" },
  }),
  ...(institucion && { icons: { icon: institucion.icono, apple: institucion.icono } }),
};

export const viewport: Viewport = {
  themeColor: institucion?.colorTema ?? "#eef1f4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={institucion?.idioma ?? segun("es-AR", "es-SV")}
      data-institucion={institucion?.id}
      className={`${archivo.variable} ${courier.variable} ${montserrat.variable} h-full`}
    >
      <body className="min-h-full">
        <Suspense fallback={<div className="min-h-dvh bg-tinta" />}>
          <Shell>{children}</Shell>
        </Suspense>
      </body>
    </html>
  );
}
