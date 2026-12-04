import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
// Supabase appelle la même clé publique « anon » ou « publishable » selon le projet.
const publicKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

/** true quand l'URL et la clé publique Supabase sont définies. */
export const isSupabaseConfigured = Boolean(url && publicKey);

/**
 * Client Supabase partagé, ou null sans configuration : l'application passe
 * alors en mode démo (données dans le navigateur).
 *
 * N'utilise que la clé publique : la sécurité repose sur les règles RLS de
 * db/schema.sql, jamais sur une clé secrète côté navigateur.
 */
export const supabase: SupabaseClient | null =
  url && publicKey
    ? createClient(url, publicKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: "maison-nur-auth",
        },
      })
    : null;
