import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

/**
 * État d'accès à /admin.
 *
 * - "demo" : Supabase non configuré, en développement local uniquement.
 * - "unconfigured" : Supabase non configuré sur un site de production → accès fermé.
 * - "signed-out" / "forbidden" / "admin" : connexion Supabase Auth + table admin_users.
 *
 * La vraie protection reste côté base (règles RLS) : ce garde évite seulement
 * d'afficher l'interface à un visiteur non autorisé.
 */
export type AdminAuthStatus =
  "loading" | "demo" | "unconfigured" | "signed-out" | "forbidden" | "admin";

export type AdminAuth = {
  status: AdminAuthStatus;
  email: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const localStatus: AdminAuthStatus = import.meta.env.DEV ? "demo" : "unconfigured";

function friendlyAuthError(message: string) {
  if (/invalid login credentials/i.test(message)) return "E-mail ou mot de passe incorrect.";
  if (/email not confirmed/i.test(message)) return "Adresse e-mail non confirmée dans Supabase.";
  if (/rate limit|too many/i.test(message)) return "Trop de tentatives, réessayez dans un instant.";
  if (/failed to fetch|network/i.test(message))
    return "Connexion impossible, vérifiez votre réseau.";
  return message;
}

export function useAdminAuth(): AdminAuth {
  // undefined = session encore inconnue (premier rendu et rendu serveur).
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });
    // Ne jamais appeler Supabase dans ce callback (verrou interne) : on stocke seulement.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !userId) {
      setIsAdmin(null);
      return;
    }
    let active = true;
    setIsAdmin(null);
    void supabase.rpc("is_admin").then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Vérification administrateur impossible", error);
      setIsAdmin(!error && data === true);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return "Supabase n'est pas configuré.";
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? friendlyAuthError(error.message) : null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, []);

  let status: AdminAuthStatus;
  if (!supabase) status = localStatus;
  else if (session === undefined) status = "loading";
  else if (!session) status = "signed-out";
  else if (isAdmin === null) status = "loading";
  else status = isAdmin ? "admin" : "forbidden";

  return { status, email: session?.user.email ?? null, signIn, signOut };
}
