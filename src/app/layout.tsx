import type { Metadata, Viewport } from "next";
import { Archivo, Courier_Prime, Montserrat } from "next/font/google";
import { Suspense } from "react";
import { Shell } from "@/components/shell";
import { institucion } from "@/lib/institucion";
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

export const metadata: Metadata = {
  title: institucion ? `LitigARG · ${institucion.sigla} — Simulador de litigación oral` : "LitigARG — Simulador de litigación oral",
  description:
    "Practicá audiencias orales del derecho argentino contra rivales con inteligencia artificial que aprenden de tu forma de litigar.",
  ...(institucion && { icons: { icon: institucion.icono, apple: institucion.icono } }),
};

export const viewport: Viewport = {
  themeColor: institucion?.colorTema ?? "#eef1f4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={institucion?.idioma ?? "es-AR"}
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
