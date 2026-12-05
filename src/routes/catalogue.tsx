import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { ProductCard, type ProductView } from "@/components/storefront/product-card";
import { ProductDetails } from "@/components/storefront/product-details";
import { Slider } from "@/components/ui/slider";
import {
  CATEGORIES,
  shopCategories,
  formatPrice,
  type Category,
  type Product,
} from "@/data/products";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";
import { filterCatalog } from "@/lib/catalog";

type CatalogSearch = { category?: Category | undefined; q?: string | undefined };

export const Route = createFileRoute("/catalogue")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => ({
    category: CATEGORIES.includes(search["category"] as Category)
      ? (search["category"] as Category)
      : undefined,
    q: typeof search["q"] === "string" ? search["q"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Catalogue — BS Meuble" },
      {
        name: "description",
        content:
          "Explorez nos cuisines, portes d'entrée, chambres, dressings et meubles TV. Filtrez par univers, prix et matériau.",
      },
      { property: "og:title", content: "Le catalogue BS Meuble" },
      {
        property: "og:description",
        content: "Des meubles contemporains à personnaliser selon votre intérieur.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const { products, catalogStatus, reloadCatalog } = useShop();
  const { category, q } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [selected, setSelected] = useState<{ product: Product; view: ProductView } | null>(null);
  const openProduct = (product: Product, view: ProductView = "details") =>
    setSelected({ product, view });
  const [maxPrice, setMaxPrice] = useState(20000);
  const [material, setMaterial] = useState("Tous");
  const [sort, setSort] = useState("selection");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(
    () => filterCatalog(products, { category, q, maxPrice, material, sort }),
    [products, category, q, maxPrice, material, sort],
  );

  // Filtres tirés du catalogue réel : ses matières, et le budget seulement si des pièces ont un prix.
  const materials = useMemo(
    () => [...new Set(products.flatMap((product) => product.materials))].sort(),
    [products],
  );
  const hasPrices = products.some((product) => product.price > 0);

  const setCategory = (next?: Category) =>
    navigate({ search: (previous) => ({ ...previous, category: next }) });
  const reset = () => {
    setMaxPrice(20000);
    setMaterial("Tous");
    setSort("selection");
    navigate({ search: {} });
  };

  return (
    <StorefrontShell>
      <section className="section-shell pt-8 sm:pt-12">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-espresso px-6 py-12 text-espresso-foreground sm:px-12 sm:py-16">
          <div className="absolute -right-16 -top-28 h-80 w-80 rounded-full border border-espresso-foreground/10" />
          <div className="absolute -right-2 -top-12 h-52 w-52 rounded-full border border-espresso-foreground/10" />
          <p className="relative text-[9px] font-bold uppercase tracking-[0.22em] text-sand">
            Le catalogue · {products.length} pièces
          </p>
          <h1 className="display-title relative mt-5 text-6xl sm:text-8xl">
            Le beau,
            <br />
            <span className="text-sand">pensé pour durer.</span>
          </h1>
          <p className="relative mt-6 max-w-lg text-xs leading-6 text-espresso-foreground/65">
            Explorez nos collections et adaptez chaque pièce à vos dimensions, vos usages et vos
            envies.
          </p>
        </div>
      </section>

      <section className="section-shell mt-8">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setCategory(undefined)}
            className={cn(
              "pill-button min-h-10 border px-5 py-2 text-[11px]",
              !category
                ? "border-espresso bg-espresso text-espresso-foreground"
                : "border-border bg-background hover:bg-card",
            )}
          >
            Tous <span className="opacity-50">{products.length}</span>
          </button>
          {shopCategories(products).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                "pill-button min-h-10 border px-5 py-2 text-[11px]",
                category === item
                  ? "border-espresso bg-espresso text-espresso-foreground"
                  : "border-border bg-background hover:bg-card",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <section className="section-shell mt-5 grid items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="rounded-[1.5rem] border border-border bg-card/50 p-5 lg:sticky lg:top-28">
          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="flex w-full cursor-pointer items-center justify-between text-xs font-extrabold lg:cursor-default"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" /> Affiner ma sélection
            </span>
            <ChevronDown
              className={cn("h-4 w-4 transition-transform lg:hidden", filtersOpen && "rotate-180")}
            />
          </button>
          <div className={cn("mt-6 space-y-7", !filtersOpen && "hidden lg:block")}>
            <div className={cn(!hasPrices && "hidden")}>
              <div className="flex items-center justify-between">
                <label htmlFor="price" className="text-[10px] font-bold uppercase tracking-widest">
                  Budget maximum
                </label>
                <span className="text-[10px] font-extrabold text-primary">
                  {formatPrice(maxPrice)}
                </span>
              </div>
              <Slider
                id="price"
                min={1000}
                max={20000}
                step={250}
                value={[maxPrice]}
                onValueChange={(values) => setMaxPrice(values[0] ?? 20000)}
                className="mt-5"
              />
              <div className="mt-2 flex justify-between text-[9px] text-muted-foreground">
                <span>1 000 DT</span>
                <span>20 000 DT</span>
              </div>
            </div>
            <div>
              <label htmlFor="material" className="text-[10px] font-bold uppercase tracking-widest">
                Matière & finition
              </label>
              <select
                id="material"
                value={material}
                onChange={(event) => setMaterial(event.target.value)}
                className="admin-field mt-3 cursor-pointer"
              >
                <option>Tous</option>
                {materials.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest">Recherche</label>
              <div className="relative mt-3">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={q ?? ""}
                  onChange={(event) =>
                    navigate({
                      search: (previous) => ({ ...previous, q: event.target.value || undefined }),
                    })
                  }
                  placeholder="Nom du meuble"
                  className="admin-field pl-9"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={reset}
              className="flex cursor-pointer items-center gap-2 text-[10px] font-bold text-muted-foreground hover:text-primary"
            >
              <X className="h-3.5 w-3.5" /> Réinitialiser les filtres
            </button>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-7 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <p className="min-w-0 truncate text-[11px] text-muted-foreground">
              <strong className="text-foreground">{filtered.length}</strong> pièce
              {filtered.length > 1 ? "s" : ""}{" "}
              {category ? `· ${category}` : "dans notre collection"}
            </p>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Trier les produits"
              className="admin-field w-auto min-w-[150px] cursor-pointer"
            >
              <option value="selection">Notre sélection</option>
              {hasPrices && <option value="price-asc">Prix croissant</option>}
              {hasPrices && <option value="price-desc">Prix décroissant</option>}
              <option value="name">Nom A–Z</option>
            </select>
          </div>
          {catalogStatus === "loading" && !products.length ? (
            <div
              className="grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3"
              aria-busy="true"
              aria-label="Chargement du catalogue"
            >
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="aspect-[4/3.4] rounded-[1.4rem] bg-card" />
                  <div className="mt-5 h-4 w-2/3 rounded-full bg-card" />
                  <div className="mt-3 h-3 w-1/3 rounded-full bg-card" />
                </div>
              ))}
            </div>
          ) : catalogStatus === "error" && !products.length ? (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-[1.5rem] bg-card/60 p-8 text-center">
              <h2 className="text-xl font-extrabold">Catalogue momentanément indisponible</h2>
              <p className="mt-2 max-w-sm text-xs text-muted-foreground">
                Nous n'avons pas pu charger nos meubles. Vérifiez votre connexion puis réessayez.
              </p>
              <button
                type="button"
                onClick={() => void reloadCatalog()}
                className="pill-button mt-6 bg-espresso text-espresso-foreground"
              >
                <RefreshCw className="h-4 w-4" /> Réessayer
              </button>
            </div>
          ) : filtered.length ? (
            <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} onDetails={openProduct} />
              ))}
            </div>
          ) : (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-[1.5rem] bg-card/60 p-8 text-center">
              <Search className="h-8 w-8 text-muted-foreground" />
              <h2 className="mt-5 text-xl font-extrabold">Aucune pièce trouvée</h2>
              <p className="mt-2 text-xs text-muted-foreground">
                Essayez d'élargir votre budget ou de retirer un filtre.
              </p>
              <button
                type="button"
                onClick={reset}
                className="pill-button mt-6 bg-espresso text-espresso-foreground"
              >
                Voir toute la collection <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>
      <ProductDetails
        product={selected?.product ?? null}
        initialView={selected?.view ?? "details"}
        onClose={() => setSelected(null)}
      />
    </StorefrontShell>
  );
}
