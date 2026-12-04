import { Star } from "lucide-react";
import { toast } from "sonner";
import { AdminHomeSettings } from "@/components/admin/admin-home-settings";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES, type Product } from "@/data/products";
import { useShop } from "@/store/shop";

export function AdminShowcase() {
  const { products, saveProduct, homeSettings } = useShop();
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
      <AdminHomeSettings />
      <div className="flex flex-wrap items-end justify-between gap-3 px-1 pt-4">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
            Notre sélection
          </p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight">Produits en vedette</h2>
          <p className="mt-1 max-w-xl text-[10px] leading-4 text-muted-foreground">
            Activez les pièces à montrer sur l'accueil : les {homeSettings.selectionCount} premières
            (dans l'ordre du catalogue) sont affichées.
          </p>
        </div>
        <span className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-[11px] font-bold">
          <Star className="h-3.5 w-3.5 text-primary" /> {featuredCount} en vedette
        </span>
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
                      <p className="mt-1 text-[9px] text-muted-foreground">
                        {product.stock}
                        {product.id === homeSettings.spotlightProductId &&
                          homeSettings.spotlightEnabled && (
                            <span className="ml-1.5 font-bold text-primary">
                              · {homeSettings.spotlightLabel}
                            </span>
                          )}
                      </p>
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
