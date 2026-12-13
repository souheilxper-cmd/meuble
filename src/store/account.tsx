import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { friendlyAuthError } from "@/lib/auth-errors";
import { localId, readStorage, writeStorage } from "@/lib/browser-storage";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

/**
 * Comptes clients de la boutique.
 *
 * - Mode « supabase » : Supabase Auth (e-mail + mot de passe). Les coordonnées
 *   sont gardées dans les métadonnées du compte ; elles ne servent jamais à
 *   donner des droits (un client n'est jamais admin, voir admin_users).
 * - Mode « local » (sans Supabase) : comptes de démonstration enregistrés dans
 *   ce navigateur uniquement.
 */

export type AccountProfile = { name: string; phone: string; city: string; address: string };
export type Account = { id: string; email: string; profile: AccountProfile };
export type AccountStatus = "loading" | "signed-out" | "signed-in";
export type SignUpInput = { email: string; password: string; profile: AccountProfile };
export type SignUpResult = { error: string | null; needsConfirmation: boolean };

type AccountContextValue = {
  mode: "supabase" | "local";
  status: AccountStatus;
  account: Account | null;
  /**
   * Le compte connecté est-il dans admin_users ? null = vérification en cours.
   * Sert à l'affichage seulement : les droits réels viennent des règles RLS.
   */
  isAdmin: boolean | null;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  /** Renvoie un message d'erreur, ou null si la connexion a réussi. */
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  /** Renvoie un message d'erreur, ou null si l'enregistrement a réussi. */
  updateProfile: (profile: AccountProfile) => Promise<string | null>;
};

const AccountContext = createContext<AccountContextValue | null>(null);

const ACCOUNTS_KEY = "maison-nur-accounts-v1";
const ALREADY_REGISTERED = "Un compte existe déjà avec cet e-mail. Connectez-vous.";

type LocalUser = {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  profile: AccountProfile;
  createdAt: string;
};
type LocalAccounts = { users: LocalUser[]; currentId: string | null };

const text = (value: unknown) => (typeof value === "string" ? value : "");

function accountFromUser(user: User): Account {
  const data = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: user.id,
    email: user.email ?? "",
    profile: {
      name: text(data["full_name"]),
      phone: text(data["phone"]),
      city: text(data["city"]),
      address: text(data["address"]),
    },
  };
}

const toMetadata = (profile: AccountProfile) => ({
  full_name: profile.name,
  phone: profile.phone,
  city: profile.city,
  address: profile.address,
});

/** Empreinte du mot de passe des comptes de démonstration (jamais stocké en clair). */
async function hashPassword(password: string, salt: string) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function AccountProvider({ children }: { children: ReactNode }) {
  const mode = isSupabaseConfigured ? "supabase" : "local";
  // undefined = session encore inconnue (rendu serveur et premier rendu).
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  // null = comptes de démonstration pas encore lus depuis le navigateur.
  const [local, setLocal] = useState<LocalAccounts | null>(null);
  // Résultat gardé avec son compte : il ne vaut jamais pour le compte suivant.
  const [adminCheck, setAdminCheck] = useState<{ userId: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!supabase) {
      const stored = readStorage<LocalAccounts>(ACCOUNTS_KEY);
      setLocal({
        users: Array.isArray(stored?.users) ? stored.users : [],
        currentId: typeof stored?.currentId === "string" ? stored.currentId : null,
      });
      return;
    }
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
    if (local) writeStorage(ACCOUNTS_KEY, local);
  }, [local]);

  const sessionUser = session?.user ?? null;
  const userId = sessionUser?.id ?? null;

  useEffect(() => {
    if (!supabase || !userId) {
      setAdminCheck(null);
      return;
    }
    let active = true;
    void supabase.rpc("is_admin").then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Vérification administrateur impossible", error);
      setAdminCheck({ userId, isAdmin: !error && data === true });
    });
    return () => {
      active = false;
    };
  }, [userId]);

  let isAdmin: boolean | null = false;
  if (mode === "supabase" && userId) {
    isAdmin = adminCheck?.userId === userId ? adminCheck.isAdmin : null;
  }

  const account = useMemo<Account | null>(() => {
    if (mode === "supabase") return sessionUser ? accountFromUser(sessionUser) : null;
    const user = local?.users.find((item) => item.id === local.currentId);
    return user ? { id: user.id, email: user.email, profile: user.profile } : null;
  }, [mode, sessionUser, local]);

  let status: AccountStatus;
  if (mode === "supabase")
    status = session === undefined ? "loading" : account ? "signed-in" : "signed-out";
  else status = local === null ? "loading" : account ? "signed-in" : "signed-out";

  const signUp = useCallback(
    async ({ email, password, profile }: SignUpInput): Promise<SignUpResult> => {
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: toMetadata(profile) },
        });
        if (error) return { error: friendlyAuthError(error), needsConfirmation: false };
        if (data.session) return { error: null, needsConfirmation: false };
        // Confirmation par e-mail encore active : Supabase masque alors un e-mail déjà inscrit.
        if (data.user && data.user.identities?.length === 0) {
          return { error: ALREADY_REGISTERED, needsConfirmation: false };
        }
        return { error: null, needsConfirmation: true };
      }
      if (local?.users.some((user) => sameEmail(user.email, email))) {
        return { error: ALREADY_REGISTERED, needsConfirmation: false };
      }
      const salt = localId();
      const user: LocalUser = {
        id: localId(),
        email: email.trim(),
        salt,
        passwordHash: await hashPassword(password, salt),
        profile,
        createdAt: new Date().toISOString(),
      };
      setLocal((current) => ({ users: [...(current?.users ?? []), user], currentId: user.id }));
      return { error: null, needsConfirmation: false };
    },
    [local],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (supabase) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error ? friendlyAuthError(error) : null;
      }
      const user = local?.users.find((item) => sameEmail(item.email, email));
      if (!user || (await hashPassword(password, user.salt)) !== user.passwordHash) {
        return "E-mail ou mot de passe incorrect.";
      }
      setLocal((current) => (current ? { ...current, currentId: user.id } : current));
      return null;
    },
    [local],
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
      return;
    }
    setLocal((current) => (current ? { ...current, currentId: null } : current));
  }, []);

  const updateProfile = useCallback(async (profile: AccountProfile) => {
    if (supabase) {
      const { data, error } = await supabase.auth.updateUser({ data: toMetadata(profile) });
      if (error) return friendlyAuthError(error);
      // onAuthStateChange suit aussi, mais on affiche tout de suite les nouvelles valeurs.
      setSession((current) => (current && data.user ? { ...current, user: data.user } : current));
      return null;
    }
    setLocal((current) =>
      current
        ? {
            ...current,
            users: current.users.map((user) =>
              user.id === current.currentId ? { ...user, profile } : user,
            ),
          }
        : current,
    );
    return null;
  }, []);

  const value = useMemo<AccountContextValue>(
    () => ({ mode, status, account, isAdmin, signUp, signIn, signOut, updateProfile }),
    [mode, status, account, isAdmin, signUp, signIn, signOut, updateProfile],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) throw new Error("useAccount must be used within AccountProvider");
  return context;
}
