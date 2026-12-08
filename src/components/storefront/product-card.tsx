import { ArrowUpRight, Heart, Images, PencilRuler, ShoppingBag } from "lucide-react";
import { WhatsAppSquareLink } from "@/components/icons/whatsapp-icon";
import { formatPrice, productPhotos, startingPrice, type Product } from "@/data/products";
import { shopWhatsAppForProduct } from "@/lib/contact";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";

/** Écran ouvert dans la fiche produit : la description, ou directement le devis sur-mesure. */
export type ProductView = "details" | "quote";

export function ProductCard({
  product,
  onDetails,
}: {
  product: Product;
  onDetails: (product: Product, view?: ProductView) => void;
}) {
  const { buyNow, favorites, toggleFavorite } = useShop();
  const favorite = favorites.includes(product.id);
  const outOfStock = product.stock === "Rupture";
  const whatsapp = shopWhatsAppForProduct(product);
  const both = product.allowStandard && product.allowCustom;
  const photoCount = productPhotos(product).length;

  return (
    <article className="group flex min-w-0 flex-col">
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
          aria-pressed={favorite}
          onClick={() => toggleFavorite(product.id)}
          className={cn(
            "glass-panel absolute right-4 top-4 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-foreground transition-transform hover:scale-105",
            favorite && "bg-primary text-primary-foreground",
          )}
        >
          <Heart className={cn("h-4 w-4", favorite && "fill-current")} />
        </button>
        {photoCount > 1 && (
          <button
            type="button"
            onClick={() => onDetails(product)}
            aria-label={`Voir les ${photoCount} photos de ${product.title}`}
            className="glass-panel absolute bottom-4 left-4 flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold text-foreground transition-colors hover:bg-espresso hover:text-espresso-foreground"
          >
            <Images className="h-3.5 w-3.5" /> {photoCount} photos
          </button>
        )}
        <button
          type="button"
          onClick={() => onDetails(product)}
          className="glass-panel absolute bottom-4 right-4 grid h-11 w-11 cursor-pointer place-items-center rounded-full text-foreground opacity-100 transition-all hover:bg-espresso hover:text-espresso-foreground lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
          aria-label={`Voir les détails de ${product.title}`}
        >
          <ArrowUpRight className="h-5 w-5" />
        </button>
      </div>
      <div className="flex flex-1 flex-col px-1 pb-1 pt-5">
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
                {startingPrice(product) && (
                  <span className="block text-[9px] font-semibold text-muted-foreground">
                    {startingPrice(product)}
                  </span>
                )}
              </>
            )}
          </p>
        </div>
        <div
          className={cn(
            "mt-auto grid items-center gap-2 pt-4",
            both
              ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
              : "grid-cols-[minmax(0,1fr)_auto]",
          )}
        >
          {product.allowStandard && (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => buyNow(product.id)}
              aria-label={
                outOfStock
                  ? `${product.title} en rupture de stock`
                  : `Commander ${product.title} en taille standard`
              }
              className="flex h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-espresso px-3 text-[11px] font-bold text-espresso-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{outOfStock ? "Rupture" : "Commander"}</span>
            </button>
          )}
          {product.allowCustom && (
            <button
              type="button"
              onClick={() => onDetails(product, "quote")}
              aria-label={`Demander un devis sur-mesure pour ${product.title}`}
              className={cn(
                "flex h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-[11px] font-bold transition-colors",
                product.allowStandard
                  ? "border border-border bg-background text-foreground hover:border-primary hover:text-primary"
                  : "bg-primary text-primary-foreground hover:bg-espresso",
              )}
            >
              <PencilRuler className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {product.allowStandard ? "Sur-mesure" : "Devis sur-mesure"}
              </span>
            </button>
          )}
          {whatsapp && (
            <WhatsAppSquareLink href={whatsapp} label={`Parler de ${product.title} sur WhatsApp`} />
          )}
        </div>
      </div>
    </article>
  );
}
