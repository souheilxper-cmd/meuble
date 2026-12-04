/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** https://<project-ref>.supabase.co */
  readonly VITE_SUPABASE_URL?: string;
  /** Clé publique « anon » (ou publishable). Jamais la clé service_role. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Nom alternatif utilisé par Lovable pour la même clé publique. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
