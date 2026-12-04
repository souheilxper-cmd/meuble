import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
// Supabase appelle la même clé publique « anon » ou « publishable » selon le projet.
const publicKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

/** true quand l'URL et la clé publique Supabase sont définies. */
export const isSupabaseConfigured = Boolean(url && publicKey);

/**
 * Configuration manifestement fausse (valeurs d'exemple de .env.example copiées
 * telles quelles, ou adresse invalide) : le site ne peut joindre aucune base.
 */
export function configProblem(url?: string, key?: string): string | null {
  if (!url || !key) return null;
  if (/votre-projet|votre-cle|your-project|your-anon/i.test(`${url} ${key}`)) {
    return "VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY contiennent encore les valeurs d'exemple de .env.example.";
  }
  if (!/^https:\/\/[^/\s]+$/i.test(url.replace(/\/+$/, ""))) {
    return `VITE_SUPABASE_URL n'est pas une adresse valide (« ${url} »).`;
  }
  return null;
}

export const supabaseConfigProblem = configProblem(url, publicKey);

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
