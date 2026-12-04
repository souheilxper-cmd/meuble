import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { ShopProvider } from "@/store/shop";
import { AccountProvider } from "@/store/account";
import { fetchHomeSettings, fetchProducts } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { Product } from "@/data/products";
import type { HomeSettings } from "@/data/site-settings";
import { Toaster } from "@/components/ui/sonner";
import { SHOP } from "@/lib/site";

/**
 * Catalogue et réglages d'affichage lus côté serveur pour que les pages soient
 * rendues complètes (SEO, partage). En cas d'échec, le navigateur les recharge.
 */
async function loadStorefront(): Promise<{
  catalog: Product[] | null;
  settings: HomeSettings | null;
}> {
  if (!isSupabaseConfigured) return { catalog: null, settings: null };
  const [catalog, settings] = await Promise.allSettled([
    fetchProducts(AbortSignal.timeout(5000)),
    fetchHomeSettings(AbortSignal.timeout(5000)),
  ]);
  if (catalog.status === "rejected") {
    console.error("Catalogue Supabase indisponible pendant le rendu serveur", catalog.reason);
  }
  if (settings.status === "rejected") {
    console.error("Réglages Supabase indisponibles pendant le rendu serveur", settings.reason);
  }
  return {
    catalog: catalog.status === "fulfilled" ? catalog.value : null,
    settings: settings.status === "fulfilled" ? settings.value : null,
  };
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="font-display text-8xl font-bold text-primary">404</p>
        <h1 className="mt-4 font-display text-5xl uppercase">Cette pièce est introuvable</h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          La page que vous cherchez a peut-être changé de place. Retournons là où tout commence.
        </p>
        <Link to="/" className="pill-button mt-7 bg-primary text-primary-foreground">
          Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-5xl uppercase">Un petit contretemps</h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          Cette page n'a pas pu se charger. Vous pouvez réessayer ou revenir à l'accueil.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="pill-button bg-primary text-primary-foreground"
          >
            Réessayer
          </button>
          <Link to="/" className="pill-button border border-border">
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "BS Meuble — Mobilier moderne" },
      {
        name: "description",
        content: "Mobilier contemporain et agencement sur mesure en Tunisie.",
      },
      { name: "author", content: "BS Meuble" },
      { property: "og:title", content: "BS Meuble" },
      {
        property: "og:description",
        content: "Mobilier contemporain et agencement sur mesure en Tunisie.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#2b211b" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", href: "/brand/icon-512.png", type: "image/png", sizes: "512x512" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    scripts: [
      // Fiche entreprise pour Google (coordonnées et réseaux sociaux).
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FurnitureStore",
          name: SHOP.name,
          slogan: SHOP.tagline,
          description: "Mobilier moderne et agencement sur mesure en Tunisie.",
          telephone: SHOP.phone,
          email: SHOP.email,
          areaServed: "TN",
          address: { "@type": "PostalAddress", addressCountry: "TN" },
          sameAs: [SHOP.social.facebook, SHOP.social.instagram],
        }),
      },
    ],
  }),
  loader: () => loadStorefront(),
  // Chargé une seule fois par visite : la boutique garde ensuite son propre état.
  staleTime: Infinity,
  shouldReload: false,
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { catalog, settings } = Route.useLoaderData();
  return (
    <QueryClientProvider client={queryClient}>
      <AccountProvider>
        <ShopProvider initialProducts={catalog} initialSettings={settings}>
          <Outlet />
          <Toaster position="bottom-right" richColors />
        </ShopProvider>
      </AccountProvider>
    </QueryClientProvider>
  );
}
