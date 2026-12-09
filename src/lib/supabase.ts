"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CLAVE_PUBLICA = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Las cuentas funcionan solo si el servidor tiene configurado el proyecto de Supabase. Sin eso, la app sigue en modo local. */
export const cuentasDisponibles = Boolean(URL_SUPABASE && CLAVE_PUBLICA);

let cliente: SupabaseClient | null = null;

/**
 * Cliente del navegador con la clave publicable. Todo el acceso a datos pasa por las políticas RLS.
 * La sesión se guarda en localStorage: la app es local primero y no necesita la sesión en el servidor.
 */
export function supabase(): SupabaseClient | null {
  if (!cuentasDisponibles || typeof window === "undefined") return null;
  cliente ??= createClient(URL_SUPABASE!, CLAVE_PUBLICA!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "litigarg-sesion" },
  });
  return cliente;
}
