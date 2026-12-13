import { useAccount } from "@/store/account";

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

export function useAdminAuth(): AdminAuth {
  const { mode, status: accountStatus, account, isAdmin, signIn, signOut } = useAccount();

  let status: AdminAuthStatus;
  if (mode === "local") status = localStatus;
  else if (accountStatus !== "signed-in") status = accountStatus;
  else if (isAdmin === null) status = "loading";
  else status = isAdmin ? "admin" : "forbidden";

  return { status, email: mode === "local" ? null : (account?.email ?? null), signIn, signOut };
}

/** Faut-il montrer le lien vers /admin ? Jamais à un visiteur ni à un client. */
export function useShowAdminLink(): boolean {
  const { status } = useAdminAuth();
  return status === "admin" || status === "demo";
}
