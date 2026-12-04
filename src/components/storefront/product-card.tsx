import { ArrowUpRight, Heart, PencilRuler, Plus } from "lucide-react";
import { toast } from "sonner";
import { formatPrice, type Product } from "@/data/products";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";

export function ProductCard({
  product,
  onDetails,
}: {
  product: Product;
  onDetails: (product: Product) => void;
}) {
  const { addToCart, favorites, toggleFavorite } = useShop();
  const favorite = favorites.includes(product.id);

  return (
    <article className="group min-w-0">
      <div className="image-zoom relative aspect-[4/3.4] rounded-[1.4rem] bg-card">
        <img
          src={product.image}
          alt={product.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="glass-panel rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
            {product.category}
          </span>
          {product.badge && (
            <span className="rounded-full bg-primary px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
              {product.badge}
            </span>
          )}
        </div>
        <button
          type="button"
          aria-label={
            favorite
              ? `Retirer ${product.title} des favoris`
              : `Ajouter ${product.title} aux favoris`
          }
          onClick={() => toggleFavorite(product.id)}
          className={cn(
            "glass-panel absolute right-4 top-4 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-foreground transition-transform hover:scale-105",
            favorite && "bg-primary text-primary-foreground",
          )}
        >
          <Heart className={cn("h-4 w-4", favorite && "fill-current")} />
        </button>
        <button
          type="button"
          onClick={() => onDetails(product)}
          className="glass-panel absolute bottom-4 right-4 grid h-11 w-11 cursor-pointer place-items-center rounded-full text-foreground opacity-100 transition-all hover:bg-espresso hover:text-espresso-foreground lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
          aria-label={`Voir les détails de ${product.title}`}
        >
          <ArrowUpRight className="h-5 w-5" />
        </button>
      </div>
      <div className="px-1 pb-1 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onDetails(product)}
              className="cursor-pointer text-left text-base font-bold tracking-tight hover:text-primary"
            >
              {product.title}
            </button>
            <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
              {product.dimensions}
            </p>
          </div>
          <p className="shrink-0 text-right text-sm font-extrabold">
            {product.allowStandard ? (
              formatPrice(product.price)
            ) : (
              <>
                Sur devis
                <span className="block text-[9px] font-semibold text-muted-foreground">
                  dès {formatPrice(product.price)}
                </span>
              </>
            )}
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
          <button
            type="button"
            onClick={() => onDetails(product)}
            className="cursor-pointer text-[11px] font-bold text-muted-foreground transition-colors hover:text-primary"
          >
            Voir détails
          </button>
          {product.allowStandard ? (
            <button
              type="button"
              disabled={product.stock === "Rupture"}
              onClick={() => {
                addToCart(product.id);
                toast.success(`${product.title} ajouté au panier`);
              }}
              className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-primary transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              {product.stock === "Rupture" ? "Indisponible" : "Ajouter au panier"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onDetails(product)}
              className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-primary transition-colors hover:text-foreground"
            >
              <PencilRuler className="h-3.5 w-3.5" /> Demander un devis
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
