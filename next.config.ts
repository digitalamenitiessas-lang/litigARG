import type { NextConfig } from "next";

// Un solo código, dos ediciones (ver src/lib/edicion.ts), elegidas al compilar con NEXT_PUBLIC_EDICION:
//   ar (o vacío): LitigARG en la raíz del dominio.
//   sv: LitigaSV bajo /sv (litigarg.marcorossi.com.ar/sv). La raíz del dominio queda para LitigARG.
// fetch, next/image y los íconos de metadata no toman el prefijo solos: usan ruta() de src/lib/ruta.ts.
const ES_SV = process.env.NEXT_PUBLIC_EDICION === "sv";
const RUTA_BASE = ES_SV ? "/sv" : "";

const nextConfig: NextConfig = {
  ...(ES_SV && { basePath: RUTA_BASE }),
  env: { RUTA_BASE },
  // Cada edición compila en su carpeta, así pueden correr las dos a la vez en desarrollo.
  distDir: ES_SV ? ".next-sv" : ".next",
  // LitigaSV sin dominio propio (la dirección nip.io o localhost): la raíz lleva a la demo.
  ...(ES_SV && {
    async redirects() {
      return [{ source: "/", destination: RUTA_BASE, basePath: false as const, permanent: false }];
    },
  }),
  cacheComponents: true,
  // El indicador de Next tapaba la tarjeta de perfil y el compositor; los errores igual se muestran.
  devIndicators: false,
  // Para probar el servidor de desarrollo desde el celular en la misma red wifi.
  allowedDevOrigins: ["192.168.1.9", "*.local"],
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
