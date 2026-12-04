import { Eye, Star } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES, type Product } from "@/data/products";
import { useShop } from "@/store/shop";

export function AdminShowcase() {
  const { products, saveProduct } = useShop();
  const setFeatured = async (product: Product, featured: boolean) => {
    try {
      await saveProduct({ ...product, featured }, false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Mise à jour impossible.");
    }
  };
  const featuredCount = products.filter((product) => product.featured).length;
  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[1fr_0.75fr]">
        <div className="rounded-[1.25rem] bg-espresso p-6 text-espresso-foreground sm:p-8">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-sand">
            Aperçu de la vitrine
          </p>
          <h2 className="display-title mt-4 text-5xl">
            Collection
            <br />
            sur-mesure
          </h2>
          <p className="mt-4 max-w-md text-[11px] leading-5 text-espresso-foreground/65">
            Le bandeau signature reste visible sur l'accueil. Sélectionnez ci-dessous les produits
            qui apparaissent dans « Notre sélection ».
          </p>
          <Link to="/" className="pill-button mt-6 bg-espresso-foreground text-espresso">
            <Eye className="h-4 w-4" /> Voir la boutique
          </Link>
        </div>
        <div className="flex flex-col justify-center rounded-[1.25rem] border border-border bg-popover p-6">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
            <Star className="h-5 w-5" />
          </span>
          <p className="mt-5 text-[10px] text-muted-foreground">Produits actuellement en vedette</p>
          <p className="mt-2 font-display text-6xl font-bold">{featuredCount}</p>
          <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
            Les quatre premiers sont affichés dans la sélection de la page d'accueil.
          </p>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {CATEGORIES.map((category) => (
          <section
            key={category}
            className="overflow-hidden rounded-[1.25rem] border border-border bg-popover"
          >
            <div className="flex items-center justify-between border-b border-border bg-card/40 px-5 py-4">
              <h2 className="text-xs font-extrabold">{category}</h2>
              <span className="text-[9px] text-muted-foreground">
                {
                  products.filter((product) => product.category === category && product.featured)
                    .length
                }{" "}
                en vedette
              </span>
            </div>
            <div className="divide-y divide-border/60 px-5">
              {products
                .filter((product) => product.category === category)
                .map((product) => (
                  <div
                    key={product.id}
                    className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 py-4"
                  >
                    <img src={product.image} alt="" className="h-12 w-12 rounded-xl object-cover" />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold">{product.title}</p>
                      <p className="mt-1 text-[9px] text-muted-foreground">{product.stock}</p>
                    </div>
                    <Switch
                      checked={product.featured}
                      onCheckedChange={(featured) => void setFeatured(product, featured)}
                      aria-label={`Afficher ${product.title} sur l'accueil`}
                    />
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
