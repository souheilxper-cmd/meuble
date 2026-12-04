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
import { fetchProducts } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { Product } from "@/data/products";
import { Toaster } from "@/components/ui/sonner";

/**
 * Catalogue lu côté serveur pour que les pages produits soient rendues
 * complètes (SEO, partage). En cas d'échec, le navigateur le recharge.
 */
async function loadCatalog(): Promise<Product[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    return await fetchProducts(AbortSignal.timeout(5000));
  } catch (error) {
    console.error("Catalogue Supabase indisponible pendant le rendu serveur", error);
    return null;
  }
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
      { title: "Maison Nūr — L'art d'habiter" },
      {
        name: "description",
        content: "Mobilier contemporain et agencement sur mesure en Tunisie.",
      },
      { name: "author", content: "Maison Nūr" },
      { property: "og:title", content: "Maison Nūr" },
      {
        property: "og:description",
        content: "Mobilier contemporain et agencement sur mesure en Tunisie.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  loader: async () => ({ catalog: await loadCatalog() }),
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
  const { catalog } = Route.useLoaderData();
  return (
    <QueryClientProvider client={queryClient}>
      <AccountProvider>
        <ShopProvider initialProducts={catalog}>
          <Outlet />
          <Toaster position="bottom-right" richColors />
        </ShopProvider>
      </AccountProvider>
    </QueryClientProvider>
  );
}
