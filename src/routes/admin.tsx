import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  Boxes,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Search,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/storefront/logo";
import { AdminOverview } from "@/components/admin/admin-overview";
import { AdminProducts } from "@/components/admin/admin-products";
import { AdminOrders } from "@/components/admin/admin-orders";
import { AdminShowcase } from "@/components/admin/admin-showcase";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "overview", label: "Vue d'ensemble", icon: LayoutDashboard },
  { id: "products", label: "Produits", icon: Boxes },
  { id: "orders", label: "Commandes & devis", icon: ClipboardList },
  { id: "showcase", label: "Vitrine & collections", icon: Star },
] as const;
type Tab = (typeof tabs)[number]["id"];

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Maison Nūr" },
      {
        name: "description",
        content: "Pilotez le catalogue, les commandes, les devis et la vitrine Maison Nūr.",
      },
      { property: "og:title", content: "Espace administrateur Maison Nūr" },
      { property: "og:description", content: "Gestion du catalogue et des demandes clients." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { orders, products, resetDemo } = useShop();
  const [tab, setTab] = useState<Tab>("overview");
  const current = tabs.find((item) => item.id === tab) ?? tabs[0];
  const pending = orders.filter((order) => order.status === "En attente").length;
  const descriptions: Record<Tab, string> = {
    overview: "Voici ce qui se passe dans votre atelier aujourd'hui.",
    products: "Ajoutez, modifiez et organisez votre catalogue.",
    orders: "Suivez chaque commande et demande de devis client.",
    showcase: "Choisissez les pièces mises en avant sur la page d'accueil.",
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
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-left text-[10px] font-bold transition-colors",
                tab === item.id
                  ? "bg-espresso-foreground text-espresso"
                  : "text-espresso-foreground/60 hover:bg-espresso-foreground/10 hover:text-espresso-foreground",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
              {item.id === "orders" && pending > 0 && (
                <span className="ml-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[8px] text-primary-foreground">
                  {pending}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="mt-auto hidden px-4 pb-5 lg:block">
          <div className="mb-3 rounded-xl bg-espresso-foreground/5 p-4">
            <p className="text-[9px] font-bold">Données de démonstration</p>
            <p className="mt-2 text-[8px] leading-4 text-espresso-foreground/50">
              Les changements sont enregistrés dans ce navigateur en attendant la connexion de votre
              base.
            </p>
            <button
              type="button"
              onClick={() => {
                resetDemo();
                toast.success("Données de démonstration restaurées");
              }}
              className="mt-3 flex cursor-pointer items-center gap-2 text-[8px] font-bold text-sand"
            >
              <RotateCcw className="h-3 w-3" /> Réinitialiser
            </button>
          </div>
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-[10px] font-bold text-espresso-foreground/60 hover:bg-espresso-foreground/10 hover:text-espresso-foreground"
          >
            <LogOut className="h-4 w-4" /> Retour à la boutique
          </Link>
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
            <button
              type="button"
              aria-label="Rechercher dans l'administration"
              className="hidden h-10 w-10 cursor-pointer place-items-center rounded-full border border-border sm:grid"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`${pending} notifications`}
              onClick={() => setTab("orders")}
              className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border"
            >
              <Bell className="h-4 w-4" />
              {pending > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
            <div className="ml-1 flex items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-sand text-[10px] font-extrabold text-espresso">
                RM
              </span>
              <div className="hidden xl:block">
                <p className="text-[10px] font-bold">Rayen Mabrouk</p>
                <p className="mt-0.5 text-[8px] text-muted-foreground">Administrateur</p>
              </div>
            </div>
          </div>
        </header>
        <div className="p-5 sm:p-8">
          <div className="mb-7 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-primary">
                Vendredi 4 décembre 2026
              </p>
              <h1 className="mt-2 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                {current.label}
              </h1>
              <p className="mt-2 text-[10px] text-muted-foreground sm:text-xs">
                {descriptions[tab]}
              </p>
            </div>
            <span className="hidden rounded-full bg-card px-4 py-2 text-[9px] font-bold sm:block">
              {products.length} meubles
            </span>
          </div>
          {tab === "overview" && <AdminOverview />}
          {tab === "products" && <AdminProducts />}
          {tab === "orders" && <AdminOrders />}
          {tab === "showcase" && <AdminShowcase />}
          <div className="mt-10 flex justify-between border-t border-border pt-5 text-[8px] text-muted-foreground lg:hidden">
            <Link to="/" className="flex items-center gap-2 font-bold">
              <LogOut className="h-3 w-3" /> Retour à la boutique
            </Link>
            <button
              type="button"
              onClick={() => {
                resetDemo();
                toast.success("Données restaurées");
              }}
              className="cursor-pointer font-bold"
            >
              Réinitialiser la démo
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
