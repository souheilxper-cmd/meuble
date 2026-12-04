import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MailCheck,
  MessageCircle,
  Package,
  PencilRuler,
  Phone,
  RotateCw,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { StatusBadge } from "@/components/admin/status-badge";
import { Field, fieldProps, focusFirstError } from "@/components/field";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/data/products";
import type { Order, QuoteRequest } from "@/data/orders";
import { formatCustomDimensions, telUrl, whatsappUrl } from "@/lib/contact";
import { formatDate } from "@/lib/format";
import {
  parseForm,
  profileSchema,
  signInSchema,
  signUpSchema,
  type FieldErrors,
} from "@/lib/forms";
import { SHOP } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useAccount, type Account } from "@/store/account";
import { useShop } from "@/store/shop";

type AccountSearch = { mode?: "inscription" | undefined };

export const Route = createFileRoute("/compte")({
  validateSearch: (search: Record<string, unknown>): AccountSearch => ({
    mode: search["mode"] === "inscription" ? "inscription" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Mon compte — Maison Nūr" },
      {
        name: "description",
        content: "Suivez vos commandes et vos devis sur-mesure Maison Nūr.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

const inputClass = "h-12 rounded-xl bg-background";
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

function AccountPage() {
  const { status } = useAccount();
  const { mode } = Route.useSearch();
  return (
    <StorefrontShell>
      <section className="section-shell pb-20 pt-8 sm:pt-12">
        {status === "loading" ? (
          <div className="flex min-h-[50vh] items-center justify-center gap-3 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement de votre espace…
          </div>
        ) : status === "signed-in" ? (
          <AccountDashboard />
        ) : (
          <AuthPanel initialView={mode === "inscription" ? "signup" : "signin"} />
        )}
      </section>
    </StorefrontShell>
  );
}

// ---------------------------------------------------------------------------
// Connexion / inscription
// ---------------------------------------------------------------------------

type AuthView = "signin" | "signup";

function AuthPanel({ initialView }: { initialView: AuthView }) {
  const { mode } = useAccount();
  const [view, setView] = useState<AuthView>(initialView);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  return (
    <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
      <div className="lg:sticky lg:top-32">
        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary">
          Espace client
        </p>
        <h1 className="display-title mt-6 text-7xl sm:text-8xl">
          Mon
          <br />
          <span className="text-primary">compte.</span>
        </h1>
        <p className="mt-7 max-w-md text-xs leading-6 text-muted-foreground">
          Créez votre compte en une minute et suivez chaque pièce, de la commande à l'installation.
        </p>
        <ul className="mt-10 space-y-5">
          <Benefit icon={<Package className="h-4 w-4" />} title="Suivi de vos commandes">
            Du statut « En attente » jusqu'à la livraison.
          </Benefit>
          <Benefit icon={<PencilRuler className="h-4 w-4" />} title="Vos devis sur-mesure">
            Dimensions, finitions et prix de chaque devis au même endroit.
          </Benefit>
          <Benefit icon={<Zap className="h-4 w-4" />} title="Commande express">
            Vos coordonnées sont pré-remplies à chaque achat.
          </Benefit>
        </ul>
      </div>

      <div className="rounded-[1.75rem] bg-card p-6 sm:p-10 lg:p-12">
        {pendingEmail ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground">
              <MailCheck className="h-7 w-7" />
            </span>
            <h2 className="mt-6 font-display text-4xl uppercase">Vérifiez vos e-mails</h2>
            <p className="mt-3 max-w-sm text-xs leading-6 text-muted-foreground">
              Un lien de confirmation a été envoyé à{" "}
              <strong className="text-foreground">{pendingEmail}</strong>. Cliquez dessus, puis
              connectez-vous.
            </p>
            <button
              type="button"
              onClick={() => {
                setPendingEmail(null);
                setView("signin");
              }}
              className="pill-button mt-7 bg-espresso text-espresso-foreground"
            >
              Se connecter
            </button>
          </div>
        ) : (
          <>
            <div
              aria-label="Connexion ou inscription"
              className="grid grid-cols-2 rounded-full border border-border bg-background p-1"
            >
              {(
                [
                  ["signin", "Se connecter"],
                  ["signup", "Créer un compte"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={view === value}
                  onClick={() => setView(value)}
                  className={cn(
                    "cursor-pointer rounded-full px-4 py-2.5 text-[11px] font-bold transition-colors",
                    view === value
                      ? "bg-espresso text-espresso-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {view === "signin" ? (
              <SignInForm onSwitch={() => setView("signup")} />
            ) : (
              <SignUpForm
                onSwitch={() => setView("signin")}
                onNeedsConfirmation={setPendingEmail}
              />
            )}
            {mode === "local" && (
              <p className="mt-6 rounded-xl bg-background/70 px-4 py-3 text-[10px] leading-4 text-muted-foreground">
                Mode démo : les comptes sont enregistrés dans ce navigateur uniquement.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Benefit({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-primary">
        {icon}
      </span>
      <span>
        <span className="block text-xs font-bold">{title}</span>
        <span className="mt-1 block text-[11px] leading-5 text-muted-foreground">{children}</span>
      </span>
    </li>
  );
}

function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl bg-destructive/10 px-4 py-3 text-[11px] font-semibold text-destructive"
    >
      {message}
    </p>
  );
}

function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn(inputClass, "pr-12")} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function SubmitButton({ submitting, children }: { submitting: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={submitting}
      className="pill-button w-full bg-primary text-primary-foreground hover:bg-espresso disabled:opacity-60"
    >
      {submitting ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> Un instant…
        </>
      ) : (
        <>
          {children} <ArrowRight className="h-4 w-4" />
        </>
      )}
    </button>
  );
}

function SignInForm({ onSwitch }: { onSwitch: () => void }) {
  const { signIn } = useAccount();
  const prefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseForm(signInSchema, event.currentTarget);
    if (!result.data) {
      setErrors(result.errors);
      focusFirstError(formRef.current);
      return;
    }
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      const error = await signIn(result.data.email, result.data.password);
      if (error) setFormError(error);
    } catch {
      setFormError("Connexion impossible, réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const props = (name: string) => fieldProps(prefix, name, errors);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mt-8 grid gap-5">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight">Bon retour parmi nous</h2>
        <p className="mt-2 text-xs text-muted-foreground">
          Connectez-vous pour suivre vos commandes et vos devis.
        </p>
      </div>
      <FormAlert message={formError} />
      <Field prefix={prefix} name="email" label="E-mail" errors={errors}>
        <Input {...props("email")} type="email" autoComplete="email" className={inputClass} />
      </Field>
      <Field prefix={prefix} name="password" label="Mot de passe" errors={errors}>
        <PasswordInput {...props("password")} autoComplete="current-password" />
      </Field>
      <SubmitButton submitting={submitting}>Se connecter</SubmitButton>
      <p className="text-center text-[11px] text-muted-foreground">
        Pas encore de compte ?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="cursor-pointer font-bold text-primary hover:text-foreground"
        >
          Créer un compte
        </button>
      </p>
      <p className="text-center text-[10px] text-muted-foreground">
        Mot de passe oublié ? Appelez-nous au{" "}
        <a href={telUrl(SHOP.phone)} className="font-bold hover:text-primary">
          {SHOP.phoneDisplay}
        </a>
        .
      </p>
    </form>
  );
}

function SignUpForm({
  onSwitch,
  onNeedsConfirmation,
}: {
  onSwitch: () => void;
  onNeedsConfirmation: (email: string) => void;
}) {
  const { signUp } = useAccount();
  const prefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseForm(signUpSchema, event.currentTarget);
    if (!result.data) {
      setErrors(result.errors);
      focusFirstError(formRef.current);
      return;
    }
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    const { data } = result;
    try {
      const outcome = await signUp({
        email: data.email,
        password: data.password,
        profile: { name: data.name, phone: data.phone, city: data.city, address: "" },
      });
      if (outcome.error) setFormError(outcome.error);
      else if (outcome.needsConfirmation) onNeedsConfirmation(data.email);
      else toast.success(`Bienvenue ${firstName(data.name)}, votre compte est prêt.`);
    } catch {
      setFormError("Inscription impossible, réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const props = (name: string) => fieldProps(prefix, name, errors);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="mt-8 grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <h2 className="text-2xl font-extrabold tracking-tight">Créer mon compte</h2>
        <p className="mt-2 text-xs text-muted-foreground">
          Gratuit, et vos coordonnées sont prêtes pour vos prochaines commandes.
        </p>
      </div>
      <div className="sm:col-span-2">
        <FormAlert message={formError} />
      </div>
      <Field prefix={prefix} name="name" label="Nom complet *" errors={errors}>
        <Input {...props("name")} autoComplete="name" className={inputClass} />
      </Field>
      <Field prefix={prefix} name="phone" label="Téléphone / WhatsApp *" errors={errors}>
        <Input
          {...props("phone")}
          type="tel"
          autoComplete="tel"
          placeholder="+216 ..."
          className={inputClass}
        />
      </Field>
      <Field prefix={prefix} name="city" label="Ville *" errors={errors}>
        <Input {...props("city")} autoComplete="address-level2" className={inputClass} />
      </Field>
      <Field prefix={prefix} name="email" label="E-mail *" errors={errors}>
        <Input {...props("email")} type="email" autoComplete="email" className={inputClass} />
      </Field>
      <Field
        prefix={prefix}
        name="password"
        label="Mot de passe *"
        errors={errors}
        hint="8 caractères minimum."
        className="sm:col-span-2"
      >
        <PasswordInput {...props("password")} autoComplete="new-password" />
      </Field>
      <div className="grid gap-4 sm:col-span-2">
        <SubmitButton submitting={submitting}>Créer mon compte</SubmitButton>
        <p className="text-center text-[11px] text-muted-foreground">
          Déjà client ?{" "}
          <button
            type="button"
            onClick={onSwitch}
            className="cursor-pointer font-bold text-primary hover:text-foreground"
          >
            Se connecter
          </button>
        </p>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Espace connecté
// ---------------------------------------------------------------------------

type Tab = "orders" | "quotes" | "profile";
type History = {
  status: "loading" | "ready" | "error";
  orders: Order[];
  quotes: QuoteRequest[];
};

function AccountDashboard() {
  const { account, signOut } = useAccount();
  const { loadMyHistory } = useShop();
  const [tab, setTab] = useState<Tab>("orders");
  const [history, setHistory] = useState<History>({ status: "loading", orders: [], quotes: [] });
  const firstLoad = useRef(true);

  const load = useCallback(async () => {
    setHistory((current) => ({ ...current, status: "loading" }));
    try {
      const data = await loadMyHistory();
      setHistory({ status: "ready", ...data });
      // Premier affichage : ouvrir directement les devis si le client n'a que des devis.
      if (firstLoad.current && !data.orders.length && data.quotes.length) setTab("quotes");
      firstLoad.current = false;
    } catch (error) {
      console.error("Historique client indisponible", error);
      setHistory((current) => ({ ...current, status: "error" }));
    }
  }, [loadMyHistory]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!account) return null;
  const first = firstName(account.profile.name);
  const tabs: [Tab, string, number | null][] = [
    ["orders", "Mes commandes", history.status === "ready" ? history.orders.length : null],
    ["quotes", "Mes devis", history.status === "ready" ? history.quotes.length : null],
    ["profile", "Mes informations", null],
  ];

  return (
    <div>
      <div className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary">
            Espace client
          </p>
          <h1 className="display-title mt-4 text-6xl sm:text-7xl">
            {first ? (
              <>
                Bonjour, <span className="text-primary">{first}.</span>
              </>
            ) : (
              "Bienvenue."
            )}
          </h1>
          <p className="mt-3 text-xs text-muted-foreground">{account.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            void signOut();
            toast.success("Vous êtes déconnecté");
          }}
          className="pill-button self-start border border-border sm:self-auto"
        >
          <LogOut className="h-4 w-4" /> Se déconnecter
        </button>
      </div>

      <div role="tablist" aria-label="Mon compte" className="mt-8 flex flex-wrap gap-2">
        {tabs.map(([value, label, count]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "cursor-pointer rounded-full px-5 py-2.5 text-[11px] font-bold transition-colors",
              tab === value
                ? "bg-espresso text-espresso-foreground"
                : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
            {count !== null && <span className="ml-2 opacity-60">{count}</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-8">
        {tab === "profile" ? (
          <ProfilePanel account={account} />
        ) : history.status === "loading" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {[0, 1].map((index) => (
              <div key={index} className="h-48 animate-pulse rounded-[1.4rem] bg-card" />
            ))}
          </div>
        ) : history.status === "error" ? (
          <div className="rounded-[1.4rem] bg-card p-10 text-center">
            <p className="text-sm font-bold">Impossible de charger votre historique.</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Vérifiez votre connexion puis réessayez.
            </p>
            <button
              type="button"
              onClick={() => void load()}
              className="pill-button mt-6 border border-border"
            >
              <RotateCw className="h-4 w-4" /> Réessayer
            </button>
          </div>
        ) : tab === "orders" ? (
          history.orders.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {history.orders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="Aucune commande pour le moment"
              text="Vos commandes en taille standard apparaîtront ici avec leur suivi."
              action={
                <Link
                  to="/catalogue"
                  search={{ category: undefined, q: undefined }}
                  className="pill-button mt-6 bg-espresso text-espresso-foreground"
                >
                  Découvrir le catalogue
                </Link>
              }
            />
          )
        ) : history.quotes.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {history.quotes.map((quote) => (
              <QuoteCard key={quote.id} quote={quote} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<PencilRuler className="h-6 w-6" />}
            title="Aucun devis pour le moment"
            text="Choisissez « Sur-mesure » sur une pièce ou décrivez votre projet : vos devis apparaîtront ici."
            action={
              <Link to="/contact" className="pill-button mt-6 bg-espresso text-espresso-foreground">
                Demander un devis
              </Link>
            }
          />
        )}
        {tab !== "profile" && history.status === "ready" && (
          <p className="mt-8 text-[10px] leading-5 text-muted-foreground">
            Les commandes et devis envoyés sans être connecté n'apparaissent pas ici. Une question ?
            Appelez-nous au{" "}
            <a href={telUrl(SHOP.phone)} className="font-bold hover:text-primary">
              {SHOP.phoneDisplay}
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-[1.4rem] bg-card px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-background text-muted-foreground">
        {icon}
      </span>
      <p className="mt-5 text-sm font-bold">{title}</p>
      <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

const ORDER_STEPS = ["En attente", "Confirmé", "En fabrication", "Livré"] as const;
const QUOTE_STEPS = ["En attente", "Devis envoyé", "Confirmé", "En fabrication", "Livré"] as const;

/** Barre d'avancement : chaque étape atteinte est colorée. */
function StatusTrack({ steps, status }: { steps: readonly string[]; status: string }) {
  if (status === "Annulé") {
    return (
      <p className="mt-5 text-[11px] text-destructive">
        Annulé. Contactez-nous pour toute question.
      </p>
    );
  }
  const current = steps.indexOf(status);
  return (
    <ol
      aria-label="Avancement"
      className={cn("mt-5 grid gap-1.5", steps.length === 5 ? "grid-cols-5" : "grid-cols-4")}
    >
      {steps.map((step, index) => (
        <li key={step} aria-current={index === current ? "step" : undefined}>
          <span
            className={cn(
              "block h-1.5 rounded-full",
              index <= current ? "bg-primary" : "bg-border",
            )}
          />
          <span
            className={cn(
              "mt-2 hidden text-[9px] font-bold sm:block",
              index <= current ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

function CardHeader({
  reference,
  date,
  status,
}: {
  reference: string;
  date: string;
  status: Order["status"] | QuoteRequest["status"];
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="font-display text-2xl font-bold tracking-wide">{reference}</p>
        <p className="mt-1 text-[10px] text-muted-foreground">{date}</p>
      </div>
      <StatusBadge status={status} />
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  return (
    <article className="rounded-[1.4rem] border border-border bg-card/60 p-5 sm:p-6">
      <CardHeader
        reference={order.reference}
        date={`Commandée le ${formatDate(order.createdAt)}`}
        status={order.status}
      />
      <StatusTrack steps={ORDER_STEPS} status={order.status} />
      <ul className="mt-5 space-y-2 border-t border-border pt-4">
        {order.items.map((item) => (
          <li key={item.productId} className="flex justify-between gap-4 text-xs">
            <span>
              <span className="font-bold">{item.quantity} ×</span> {item.title}
            </span>
            <span className="shrink-0 text-muted-foreground">
              {formatPrice(item.price * item.quantity)}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4">
        <span className="text-[10px] text-muted-foreground">
          {order.customer.city ? `Livraison à ${order.customer.city} · ` : ""}paiement à la
          livraison
        </span>
        <span className="shrink-0 text-base font-extrabold">{formatPrice(order.total)}</span>
      </div>
    </article>
  );
}

function quoteTitle(quote: QuoteRequest) {
  if (quote.productTitle) return `${quote.productTitle} sur-mesure`;
  const category = quote.productCategory ?? "sur-mesure";
  return category.startsWith("Projet") ? category : `Projet ${category}`;
}

function QuoteCard({ quote }: { quote: QuoteRequest }) {
  const dimensions = formatCustomDimensions(quote);
  const details = [dimensions, quote.material, quote.budget].filter(Boolean).join(" · ");
  const price = quote.quotedPrice != null ? formatPrice(quote.quotedPrice) : null;
  const acceptOnWhatsApp =
    price && SHOP.whatsapp
      ? whatsappUrl(
          SHOP.whatsapp,
          `Bonjour, je souhaite valider le devis ${quote.reference} (${price}).`,
        )
      : null;

  return (
    <article className="rounded-[1.4rem] border border-border bg-card/60 p-5 sm:p-6">
      <CardHeader
        reference={quote.reference}
        date={`Demandé le ${formatDate(quote.createdAt)}`}
        status={quote.status}
      />
      <p className="mt-4 text-sm font-extrabold">{quoteTitle(quote)}</p>
      {details && <p className="mt-1 text-[11px] text-muted-foreground">{details}</p>}
      <StatusTrack steps={QUOTE_STEPS} status={quote.status} />
      {price ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-background p-4">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              Votre devis
            </p>
            <p className="mt-1 text-xl font-extrabold">{price}</p>
          </div>
          {quote.status === "Devis envoyé" &&
            (acceptOnWhatsApp ? (
              <a
                href={acceptOnWhatsApp}
                target="_blank"
                rel="noreferrer"
                className="pill-button bg-primary text-xs text-primary-foreground"
              >
                <MessageCircle className="h-4 w-4" /> Valider sur WhatsApp
              </a>
            ) : (
              <a
                href={telUrl(SHOP.phone)}
                className="pill-button bg-primary text-xs text-primary-foreground"
              >
                <Phone className="h-4 w-4" /> Appeler pour valider
              </a>
            ))}
        </div>
      ) : (
        quote.status !== "Annulé" && (
          <p className="mt-5 rounded-2xl bg-background p-4 text-[11px] leading-5 text-muted-foreground">
            Chiffrage en cours : l'atelier vous recontacte sous 24 h ouvrées.
          </p>
        )
      )}
    </article>
  );
}

function ProfilePanel({ account }: { account: Account }) {
  const { updateProfile } = useAccount();
  const prefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseForm(profileSchema, event.currentTarget);
    if (!result.data) {
      setErrors(result.errors);
      focusFirstError(formRef.current);
      return;
    }
    setErrors({});
    setSaving(true);
    const { data } = result;
    try {
      const error = await updateProfile({
        name: data.name,
        phone: data.phone,
        city: data.city,
        address: data.address ?? "",
      });
      if (error) toast.error(error);
      else toast.success("Vos informations sont enregistrées");
    } catch {
      toast.error("Enregistrement impossible, réessayez.");
    } finally {
      setSaving(false);
    }
  };

  const props = (name: string) => fieldProps(prefix, name, errors);
  const { profile } = account;

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      className="grid max-w-3xl gap-5 rounded-[1.4rem] bg-card p-6 sm:grid-cols-2 sm:p-8"
    >
      <div className="sm:col-span-2">
        <h2 className="text-xl font-extrabold">Mes informations</h2>
        <p className="mt-2 text-xs text-muted-foreground">
          Elles pré-remplissent vos prochaines commandes et demandes de devis.
        </p>
      </div>
      <Field prefix={prefix} name="name" label="Nom complet *" errors={errors}>
        <Input
          {...props("name")}
          defaultValue={profile.name}
          autoComplete="name"
          className={inputClass}
        />
      </Field>
      <Field prefix={prefix} name="phone" label="Téléphone / WhatsApp *" errors={errors}>
        <Input
          {...props("phone")}
          defaultValue={profile.phone}
          type="tel"
          autoComplete="tel"
          className={inputClass}
        />
      </Field>
      <Field prefix={prefix} name="city" label="Ville *" errors={errors}>
        <Input
          {...props("city")}
          defaultValue={profile.city}
          autoComplete="address-level2"
          className={inputClass}
        />
      </Field>
      <div className="grid content-start gap-2">
        <p className="text-[10px] font-bold">E-mail</p>
        <p className="flex h-12 items-center truncate rounded-xl border border-border px-4 text-xs text-muted-foreground">
          {account.email}
        </p>
      </div>
      <Field
        prefix={prefix}
        name="address"
        label="Adresse de livraison"
        errors={errors}
        className="sm:col-span-2"
      >
        <Input
          {...props("address")}
          defaultValue={profile.address}
          autoComplete="street-address"
          placeholder="Rue, immeuble, étage…"
          className={inputClass}
        />
      </Field>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={saving}
          className="pill-button bg-primary text-primary-foreground hover:bg-espresso disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Enregistrer
        </button>
      </div>
    </form>
  );
}
