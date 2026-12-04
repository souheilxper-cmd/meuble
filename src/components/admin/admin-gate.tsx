import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  LockKeyhole,
  LogOut,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { Logo } from "@/components/storefront/logo";
import { Input } from "@/components/ui/input";
import { supabaseConfigProblem } from "@/lib/supabase";

function GateShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-[1.5rem] border border-border bg-popover p-7 shadow-soft">
          {children}
        </div>
        <Link
          to="/"
          className="mt-6 flex items-center justify-center gap-2 text-[10px] font-bold text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-3 w-3" /> Retour à la boutique
        </Link>
      </div>
    </div>
  );
}

export function AdminLoading() {
  return (
    <div className="grid min-h-screen place-items-center bg-background">
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Vérification de l'accès…
      </p>
    </div>
  );
}

export function AdminLogin({
  onSignIn,
}: {
  onSignIn: (email: string, password: string) => Promise<string | null>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    const message = await onSignIn(String(data.get("email")).trim(), String(data.get("password")));
    setSubmitting(false);
    if (message) setError(message);
  };

  return (
    <GateShell>
      <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
        <LockKeyhole className="h-5 w-5" />
      </span>
      <h1 className="mt-5 text-xl font-extrabold tracking-tight">Espace administrateur</h1>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Connectez-vous avec votre compte administrateur pour gérer le catalogue, les commandes et
        les devis.
      </p>
      {supabaseConfigProblem && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-[11px] leading-5 text-destructive"
        >
          <p className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0" /> Site non relié à Supabase
          </p>
          <p className="mt-1.5">
            {supabaseConfigProblem} Dans Vercel → Settings → Environment Variables, mettez la vraie
            adresse et la clé publique de votre projet, puis redéployez.
          </p>
        </div>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="grid gap-2 text-[10px] font-bold">
          E-mail
          <Input
            name="email"
            type="email"
            required
            autoComplete="username"
            className="h-11 rounded-xl bg-card"
          />
        </label>
        <label className="grid gap-2 text-[10px] font-bold">
          Mot de passe
          <Input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="h-11 rounded-xl bg-card"
          />
        </label>
        {error && (
          <p role="alert" className="text-[11px] font-semibold text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="pill-button w-full bg-primary text-primary-foreground hover:bg-espresso disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Se connecter
        </button>
      </form>
    </GateShell>
  );
}

export function AdminForbidden({
  email,
  onSignOut,
}: {
  email: string | null;
  onSignOut: () => void;
}) {
  return (
    <GateShell>
      <span className="grid h-11 w-11 place-items-center rounded-full bg-destructive/10 text-destructive">
        <ShieldAlert className="h-5 w-5" />
      </span>
      <h1 className="mt-5 text-xl font-extrabold tracking-tight">Accès réservé</h1>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Le compte <strong className="text-foreground">{email}</strong> n'est pas administrateur de
        la boutique. Ajoutez-le à la table <code>admin_users</code> dans Supabase, puis
        reconnectez-vous.
      </p>
      <button
        type="button"
        onClick={onSignOut}
        className="pill-button mt-6 w-full border border-border"
      >
        <LogOut className="h-4 w-4" /> Changer de compte
      </button>
    </GateShell>
  );
}

export function AdminUnconfigured() {
  return (
    <GateShell>
      <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
        <Wrench className="h-5 w-5" />
      </span>
      <h1 className="mt-5 text-xl font-extrabold tracking-tight">Configuration requise</h1>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        L'administration nécessite une base Supabase. Ajoutez <code>VITE_SUPABASE_URL</code> et{" "}
        <code>VITE_SUPABASE_ANON_KEY</code> dans les variables d'environnement du site, puis
        redéployez.
      </p>
    </GateShell>
  );
}
