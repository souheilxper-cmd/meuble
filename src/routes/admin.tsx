import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  AlertTriangle,
  Bell,
  Boxes,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  LogOut,
  PencilRuler,
  RefreshCw,
  RotateCcw,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/storefront/logo";
import { AdminOverview } from "@/components/admin/admin-overview";
import { AdminProducts } from "@/components/admin/admin-products";
import { AdminOrders } from "@/components/admin/admin-orders";
import { AdminQuotes } from "@/components/admin/admin-quotes";
import { AdminShowcase } from "@/components/admin/admin-showcase";
import {
  AdminForbidden,
  AdminLoading,
  AdminLogin,
  AdminUnconfigured,
} from "@/components/admin/admin-gate";
import { useAdminAuth, type AdminAuth } from "@/lib/admin-auth";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "overview", label: "Vue d'ensemble", icon: LayoutDashboard },
  { id: "quotes", label: "Demandes de devis", icon: PencilRuler },
  { id: "orders", label: "Commandes", icon: ClipboardList },
  { id: "products", label: "Produits", icon: Boxes },
  { id: "showcase", label: "Page d'accueil", icon: LayoutTemplate },
] as const;
type Tab = (typeof tabs)[number]["id"];

const descriptions: Record<Tab, string> = {
  overview: "Voici ce qui se passe dans votre atelier aujourd'hui.",
  quotes: "Chiffrez les projets sur-mesure et répondez à vos clients.",
  orders: "Suivez les commandes en taille standard, de la confirmation à la livraison.",
  products: "Ajoutez, modifiez et organisez votre catalogue.",
  showcase: "Bandeau, image d'accueil, carte « Nouvelle collection » et produits en vedette.",
};

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Maison Nūr" },
      {
        name: "description",
        content: "Pilotez le catalogue, les commandes, les devis et la vitrine Maison Nūr.",
      },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const auth = useAdminAuth();
  const { clearAdminData } = useShop();

  const signOut = async () => {
    await auth.signOut();
    clearAdminData();
  };

  switch (auth.status) {
    case "loading":
      return <AdminLoading />;
    case "unconfigured":
      return <AdminUnconfigured />;
    case "signed-out":
      return <AdminLogin onSignIn={auth.signIn} />;
    case "forbidden":
      return <AdminForbidden email={auth.email} onSignOut={() => void signOut()} />;
    default:
      return <AdminDashboard auth={auth} onSignOut={signOut} />;
  }
}

function AdminDashboard({ auth, onSignOut }: { auth: AdminAuth; onSignOut: () => Promise<void> }) {
  const { mode, orders, quotes, products, adminStatus, adminError, refreshAdminData, resetDemo } =
    useShop();
  const [tab, setTab] = useState<Tab>("overview");
  const [today, setToday] = useState<string | null>(null);
  const current = tabs.find((item) => item.id === tab) ?? tabs[0];
  const pendingOrders = orders.filter((order) => order.status === "En attente").length;
  const pendingQuotes = quotes.filter((quote) => quote.status === "En attente").length;
  const badges: Partial<Record<Tab, number>> = { orders: pendingOrders, quotes: pendingQuotes };
  const demo = auth.status === "demo";
  const email = auth.email ?? "";
  const initials = demo ? "DÉ" : email.slice(0, 2).toUpperCase() || "AD";

  useEffect(() => {
    const label = format(new Date(), "EEEE d MMMM yyyy", { locale: fr });
    setToday(label.charAt(0).toUpperCase() + label.slice(1));
    void refreshAdminData();
  }, [refreshAdminData]);

  // Nouvelles commandes et demandes de devis : actualisation automatique
  // toutes les 30 s (onglet visible) et au retour sur la page.
  useEffect(() => {
    if (mode === "local") return;
    let last = Date.now();
    const tick = (minAge: number) => {
      if (document.visibilityState !== "visible" || Date.now() - last < minAge) return;
      last = Date.now();
      void refreshAdminData({ silent: true });
    };
    const timer = window.setInterval(() => tick(25_000), 30_000);
    const onFocus = () => tick(5_000);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [mode, refreshAdminData]);

  // Prévenir l'administrateur de ce qui vient d'arriver.
  const knownIds = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (mode === "local" || adminStatus !== "ready") return;
    const known = knownIds.current;
    knownIds.current = new Set([...orders, ...quotes].map((item) => item.id));
    if (!known) return;
    const newOrders = orders.filter((order) => !known.has(order.id));
    const newQuotes = quotes.filter((quote) => !known.has(quote.id));
    if (newOrders.length) {
      toast.success(
        newOrders.length === 1
          ? `Nouvelle commande ${newOrders[0]?.reference} · ${newOrders[0]?.customer.name}`
          : `${newOrders.length} nouvelles commandes`,
        { action: { label: "Voir", onClick: () => setTab("orders") }, duration: 10_000 },
      );
    }
    if (newQuotes.length) {
      toast.success(
        newQuotes.length === 1
          ? `Nouvelle demande sur-mesure ${newQuotes[0]?.reference} · ${newQuotes[0]?.customer.name}`
          : `${newQuotes.length} nouvelles demandes sur-mesure`,
        { action: { label: "Voir", onClick: () => setTab("quotes") }, duration: 10_000 },
      );
    }
  }, [mode, adminStatus, orders, quotes]);

  const reset = () => {
    resetDemo();
    toast.success("Données de démonstration restaurées");
  };

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-border bg-espresso text-espresso-foreground lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0">
        <div className="flex h-[76px] items-center justify-between px-5 lg:h-[92px] lg:px-6">
          <Logo light />
          <span className="rounded-full bg-espresso-foreground/10 px-2.5 py-1 text-[8px] font-bold uppercase tracking-wider lg:hidden">
            Admin
          </span>
        </div>
        <nav
          className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-4 lg:mt-5 lg:flex-col lg:px-4"
          aria-label="Navigation administrateur"
        >
          {tabs.map((item) => {
            const badge = badges[item.id] ?? 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={tab === item.id ? "page" : undefined}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-left text-[10px] font-bold transition-colors",
                  tab === item.id
                    ? "bg-espresso-foreground text-espresso"
                    : "text-espresso-foreground/60 hover:bg-espresso-foreground/10 hover:text-espresso-foreground",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {badge > 0 && (
                  <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[8px] text-primary-foreground">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="mt-auto hidden px-4 pb-5 lg:block">
          {mode === "local" && (
            <div className="mb-3 rounded-xl bg-espresso-foreground/5 p-4">
              <p className="text-[9px] font-bold">Mode démo</p>
              <p className="mt-2 text-[8px] leading-4 text-espresso-foreground/50">
                Supabase n'est pas configuré : les changements restent dans ce navigateur.
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-3 flex cursor-pointer items-center gap-2 text-[8px] font-bold text-sand"
              >
                <RotateCcw className="h-3 w-3" /> Réinitialiser
              </button>
            </div>
          )}
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-[10px] font-bold text-espresso-foreground/60 hover:bg-espresso-foreground/10 hover:text-espresso-foreground"
          >
            <Store className="h-4 w-4" /> Voir la boutique
          </Link>
          {!demo && (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-[10px] font-bold text-espresso-foreground/60 hover:bg-espresso-foreground/10 hover:text-espresso-foreground"
            >
              <LogOut className="h-4 w-4" /> Se déconnecter
            </button>
          )}
        </div>
      </aside>
      <main className="min-w-0">
        <header className="flex h-[76px] items-center justify-between border-b border-border bg-popover/70 px-5 backdrop-blur-xl sm:px-8 lg:h-[92px]">
          <div className="flex min-w-0 items-center gap-2 text-[10px] text-muted-foreground">
            <span className="hidden sm:block">Administration</span>
            <ChevronRight className="hidden h-3 w-3 sm:block" />
            <strong className="truncate text-foreground">{current.label}</strong>
          </div>
          <div className="flex items-center gap-2">
            {mode === "supabase" && (
              <button
                type="button"
                aria-label="Actualiser les commandes et devis"
                onClick={() => void refreshAdminData()}
                disabled={adminStatus === "loading"}
                className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border disabled:opacity-60"
              >
                <RefreshCw className={cn("h-4 w-4", adminStatus === "loading" && "animate-spin")} />
              </button>
            )}
            <button
              type="button"
              aria-label={`${pendingQuotes + pendingOrders} demandes en attente`}
              onClick={() => setTab(pendingQuotes ? "quotes" : "orders")}
              className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border"
            >
              <Bell className="h-4 w-4" />
              {pendingQuotes + pendingOrders > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
            <div className="ml-1 flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-sand text-[10px] font-extrabold text-espresso">
                {initials}
              </span>
              <div className="hidden xl:block">
                <p className="max-w-[180px] truncate text-[10px] font-bold">
                  {demo ? "Mode démo" : email}
                </p>
                <p className="mt-0.5 text-[8px] text-muted-foreground">Administrateur</p>
              </div>
            </div>
          </div>
        </header>
        <div className="p-5 sm:p-8">
          {adminStatus === "error" && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-xs"
            >
              <p className="flex items-center gap-2 font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {adminError ?? "Les commandes et devis n'ont pas pu être chargés."}
              </p>
              <button
                type="button"
                onClick={() => void refreshAdminData()}
                className="pill-button border border-border px-4 py-2 text-[11px]"
              >
                Réessayer
              </button>
            </div>
          )}
          <div className="mb-7 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
            <div className="min-w-0">
              <p className="min-h-[14px] text-[9px] font-bold uppercase tracking-[0.18em] text-primary">
                {today}
              </p>
              <h1 className="mt-2 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                {current.label}
              </h1>
              <p className="mt-2 text-[10px] text-muted-foreground sm:text-xs">
                {descriptions[tab]}
              </p>
            </div>
            <span className="hidden items-center gap-2 rounded-full bg-card px-4 py-2 text-[9px] font-bold sm:flex">
              {adminStatus === "loading" && <Loader2 className="h-3 w-3 animate-spin" />}
              {products.length} meubles
            </span>
          </div>
          {tab === "overview" && <AdminOverview />}
          {tab === "quotes" && <AdminQuotes />}
          {tab === "orders" && <AdminOrders />}
          {tab === "products" && <AdminProducts />}
          {tab === "showcase" && <AdminShowcase />}
          <div className="mt-10 flex justify-between border-t border-border pt-5 text-[9px] text-muted-foreground lg:hidden">
            <Link to="/" className="flex items-center gap-2 font-bold">
              <Store className="h-3 w-3" /> Voir la boutique
            </Link>
            {demo ? (
              <button type="button" onClick={reset} className="cursor-pointer font-bold">
                Réinitialiser la démo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="flex cursor-pointer items-center gap-2 font-bold"
              >
                <LogOut className="h-3 w-3" /> Se déconnecter
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
