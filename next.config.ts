import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
