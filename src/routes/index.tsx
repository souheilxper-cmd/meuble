import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Hammer,
  HeartHandshake,
  MoveRight,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { CategoryCard } from "@/components/storefront/category-card";
import { ProductCard, type ProductView } from "@/components/storefront/product-card";
import { ProductDetails } from "@/components/storefront/product-details";
import { priceLabel, shopCategories, type Product } from "@/data/products";
import { DEFAULT_HERO_IMAGE, spotlightProduct } from "@/data/site-settings";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BS Meuble — Mobilier & agencement sur mesure en Tunisie" },
      {
        name: "description",
        content:
          "Cuisines, dressings, chambres, portes et meubles TV contemporains, dessinés et fabriqués sur mesure en Tunisie.",
      },
      { property: "og:title", content: "BS Meuble — Mobilier moderne" },
      {
        property: "og:description",
        content:
          "Des pièces singulières, des matières nobles et un savoir-faire sur mesure pour votre intérieur.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: DEFAULT_HERO_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: DEFAULT_HERO_IMAGE },
    ],
  }),
  component: HomePage,
});

/** Grille « Explorer par univers » selon le nombre de catégories qui ont des produits. */
const CATEGORY_GRID: Record<number, string> = {
  4: "grid grid-cols-2 gap-3 lg:grid-cols-4",
  6: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6",
  7: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7",
};

function HomePage() {
  const { products, homeSettings } = useShop();
  const [selected, setSelected] = useState<{ product: Product; view: ProductView } | null>(null);
  const openProduct = (product: Product, view: ProductView = "details") =>
    setSelected({ product, view });
  // « Notre sélection » : les produits en vedette (onglet Page d'accueil de l'admin).
  const featuredProducts = products.filter((product) => product.featured);
  const featured = (featuredProducts.length ? featuredProducts : products).slice(
    0,
    homeSettings.selectionCount,
  );
  const spotlight = spotlightProduct(homeSettings, products);
  const categories = shopCategories(products);

  return (
    <StorefrontShell>
      <section className="section-shell pt-5 sm:pt-8">
        <div className="grid overflow-hidden rounded-[1.75rem] border border-border/60 bg-card/45 lg:min-h-[620px] lg:grid-cols-[0.84fr_1.16fr]">
          <div className="hero-enter relative z-10 flex flex-col justify-center px-6 py-12 sm:px-10 lg:px-12 lg:py-14 xl:px-16">
            <div className="flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
              <span className="h-px w-8 bg-primary" /> Des intérieurs qui vous ressemblent
            </div>
            <h1 className="display-title mt-6 text-[clamp(3.7rem,6.2vw,6.3rem)] text-espresso">
              Design.
              <br />
              Élégance.
              <br />
              <span className="text-primary">Votre intérieur.</span>
            </h1>
            <p className="mt-7 max-w-md text-xs leading-6 text-muted-foreground sm:text-[13px]">
              Mobilier contemporain et menuiserie d'exception, pensés pour votre quotidien. Dessiné
              avec intention. Fabriqué avec précision.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/catalogue"
                search={{ category: undefined, q: undefined }}
                className="pill-button bg-primary text-primary-foreground shadow-elegant hover:bg-espresso"
              >
                Explorer le catalogue <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/collections"
                className="pill-button border border-border bg-background/60 hover:bg-background"
              >
                Nos réalisations <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-9 flex items-center gap-4">
              <div className="flex -space-x-2">
                {["IN", "AM", "SY"].map((initials, index) => (
                  <span
                    key={initials}
                    className={`grid h-9 w-9 place-items-center rounded-full border-2 border-background text-[8px] font-extrabold ${index === 1 ? "bg-sand text-espresso" : "bg-espresso text-espresso-foreground"}`}
                  >
                    {initials}
                  </span>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <strong className="text-xs">350+ intérieurs</strong>
                  <span className="flex text-primary">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className="h-2.5 w-2.5 fill-current" />
                    ))}
                  </span>
                </div>
                <p className="mt-1 text-[9px] text-muted-foreground">
                  imaginés et installés avec soin
                </p>
              </div>
            </div>
          </div>
          <div className="hero-enter-delay relative min-h-[470px] overflow-hidden sm:min-h-[570px] lg:min-h-full">
            <img
              src={homeSettings.heroImage}
              alt="Salon contemporain aux matières naturelles signé BS Meuble"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/20 via-transparent to-transparent" />
            <div className="glass-panel absolute left-4 top-4 flex items-center gap-3 rounded-2xl p-3.5 text-espresso shadow-float sm:left-6 sm:top-6">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Truck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold">Livraison & installation</p>
                <p className="mt-1 text-[8px] text-muted-foreground">Partout en Tunisie</p>
              </div>
            </div>
            {spotlight && (
              <button
                type="button"
                onClick={() => openProduct(spotlight)}
                aria-label={`${homeSettings.spotlightLabel} : voir ${spotlight.title}`}
                className="glass-panel group absolute bottom-5 left-4 right-4 grid cursor-pointer grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 rounded-[1.25rem] p-3 text-left text-espresso shadow-float transition-transform hover:-translate-y-0.5 sm:bottom-7 sm:left-auto sm:right-6 sm:w-[305px] sm:p-4"
              >
                <img src={spotlight.image} alt="" className="h-16 w-16 rounded-xl object-cover" />
                <span className="min-w-0">
                  <span className="block text-[8px] font-bold uppercase tracking-widest text-primary">
                    {homeSettings.spotlightLabel}
                  </span>
                  <span className="mt-1 block truncate text-xs font-extrabold">
                    {spotlight.title}
                  </span>
                  <span className="mt-1 block text-[10px] font-bold">{priceLabel(spotlight)}</span>
                </span>
                <span className="circle-button bg-espresso text-espresso-foreground transition-colors group-hover:bg-primary">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </button>
            )}
            <div className="glass-panel absolute bottom-36 right-5 hidden items-center gap-2.5 rounded-full px-4 py-3 text-espresso shadow-float sm:flex lg:bottom-auto lg:right-6 lg:top-28">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="text-[9px] font-extrabold">Sur mesure & garanti 5 ans</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell mt-5 sm:mt-7" aria-labelledby="categories-title">
        <div className="mb-5 flex items-end justify-between gap-4 px-1">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-primary">
              Vos espaces, notre expertise
            </p>
            <h2 id="categories-title" className="mt-2 text-lg font-extrabold tracking-tight">
              Explorer par univers
            </h2>
          </div>
          <Link
            to="/catalogue"
            search={{ category: undefined, q: undefined }}
            className="hidden items-center gap-2 text-[10px] font-bold text-muted-foreground hover:text-primary sm:flex"
          >
            Tout le catalogue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div
          className={
            CATEGORY_GRID[categories.length] ??
            "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
          }
        >
          {categories.map((category) => (
            <CategoryCard key={category} category={category} />
          ))}
        </div>
      </section>

      <section className="section-shell mt-20 sm:mt-28" aria-labelledby="selection-title">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
              Les pièces de l'atelier
            </p>
            <h2 id="selection-title" className="display-title mt-4 text-5xl sm:text-6xl">
              Notre sélection<span className="text-primary">.</span>
            </h2>
          </div>
          <Link
            to="/catalogue"
            search={{ category: undefined, q: undefined }}
            className="circle-button mb-1 border border-border bg-background hover:bg-primary hover:text-primary-foreground"
            aria-label="Voir toute la sélection"
          >
            <ArrowUpRight className="h-5 w-5" />
          </Link>
        </div>
        <div className="mt-8 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} onDetails={openProduct} />
          ))}
        </div>
      </section>

      <section className="section-shell mt-24 sm:mt-32">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="image-zoom min-h-[420px] rounded-[1.75rem]">
            <img
              src="https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=88"
              alt="Détails de menuiserie dans un intérieur contemporain"
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="flex flex-col justify-center rounded-[1.75rem] bg-card p-7 sm:p-12">
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
              Du trait à la matière
            </p>
            <h2 className="display-title mt-5 text-5xl sm:text-6xl">
              Votre histoire.
              <br />
              Notre savoir-faire.
            </h2>
            <p className="mt-6 text-xs leading-6 text-muted-foreground">
              De la première esquisse à la dernière finition, un seul interlocuteur donne vie à
              votre projet. Chaque pièce est ajustée au millimètre, dans notre atelier en Tunisie.
            </p>
            <div className="mt-8 space-y-5">
              {[
                {
                  icon: HeartHandshake,
                  title: "Une écoute attentive",
                  text: "Vos usages guident chaque décision.",
                },
                {
                  icon: Hammer,
                  title: "Une fabrication maîtrisée",
                  text: "Matériaux choisis et finitions durables.",
                },
                {
                  icon: Check,
                  title: "Une pose impeccable",
                  text: "Livraison, installation et suivi inclus.",
                },
              ].map((item) => (
                <div key={item.title} className="flex gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-background text-primary">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-extrabold">{item.title}</h3>
                    <p className="mt-1 text-[11px] text-muted-foreground">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/a-propos"
              className="mt-9 flex items-center gap-2 text-[11px] font-extrabold text-primary hover:text-foreground"
            >
              Découvrir notre atelier <MoveRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section-shell mt-24 sm:mt-32">
        <div className="relative min-h-[430px] overflow-hidden rounded-[1.75rem] bg-espresso text-espresso-foreground">
          <img
            src="https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1800&q=88"
            alt="Collection sur mesure BS Meuble"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-espresso via-espresso/85 to-espresso/5" />
          <div className="relative z-10 flex min-h-[430px] max-w-2xl flex-col items-start justify-center p-7 sm:p-12 lg:p-16">
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-sand">
              Collection signature · 2026
            </p>
            <h2 className="display-title mt-5 text-6xl sm:text-7xl">
              Collection
              <br />
              sur-mesure
            </h2>
            <p className="mt-6 max-w-md text-xs leading-6 text-espresso-foreground/70">
              Des volumes justes, des matières sensibles et aucune limite à votre imagination.
              Créons ensemble la pièce qui n'existe que chez vous.
            </p>
            <Link
              to="/collections"
              className="pill-button mt-8 bg-espresso-foreground text-espresso hover:bg-sand"
            >
              Découvrir la collection <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="absolute bottom-6 right-6 hidden gap-2 sm:flex">
            <span className="circle-button bg-espresso-foreground/15 text-espresso-foreground">
              <ArrowDownRight className="h-4 w-4" />
            </span>
            <Link
              to="/contact"
              className="circle-button bg-espresso-foreground text-espresso"
              aria-label="Démarrer un projet"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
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
