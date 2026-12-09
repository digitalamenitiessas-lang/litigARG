"use client";

import { institucion } from "@/lib/institucion";
import { ruta } from "@/lib/ruta";

/** Último recurso: falla el marco de la app (barra lateral, perfil). Reemplaza al layout, así que no tiene sus estilos ni su letra. */
export default function ErrorGeneral({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang={institucion?.idioma ?? "es-AR"}>
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#eef1f7", color: "#0d2a4e", fontFamily: "system-ui, sans-serif" }}>
        <title>Algo falló</title>
        <div role="alert" style={{ maxWidth: "34rem", padding: "24px", textAlign: "center" }}>
          <p style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Algo falló al abrir el simulador.</p>
          <p style={{ color: "#4a5b70", lineHeight: 1.5 }}>El progreso sigue guardado en este navegador. Reintentar suele alcanzar; si no, conviene volver al inicio.</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 20 }}>
            <button type="button" onClick={() => retry()} style={{ font: "inherit", fontWeight: 600, padding: "10px 18px", borderRadius: 10, border: 0, background: "#074e8c", color: "#fff", cursor: "pointer" }}>
              Reintentar
            </button>
            <a href={ruta("/")} style={{ font: "inherit", padding: "10px 18px", borderRadius: 10, border: "1px solid #c8d2e0", color: "#0d2a4e", textDecoration: "none", background: "#fff" }}>
              Volver al inicio
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
