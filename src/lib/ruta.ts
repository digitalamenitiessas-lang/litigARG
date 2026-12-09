// Prefijo de la app si se sirve bajo una subruta (basePath en next.config.ts, que fija RUTA_BASE): LitigARG va en la raíz (vacío)
// y LitigaSV bajo /sv (litigarg.marcorossi.com.ar/sv).
// Link, useRouter y redirect agregan el prefijo solos; fetch, next/image y los íconos de metadata no: pasarlos por ruta().
export const RUTA_BASE = process.env.RUTA_BASE ?? "";

export const ruta = (camino: string) => `${RUTA_BASE}${camino}`;
