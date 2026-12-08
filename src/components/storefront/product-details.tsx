import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MessageCircle,
  PencilRuler,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { WhatsAppSquareLink } from "@/components/icons/whatsapp-icon";
import type { ProductView } from "@/components/storefront/product-card";
import { QuoteRequestForm } from "@/components/storefront/quote-request-form";
import { formatPrice, productPhotos, startingPrice, type Product } from "@/data/products";
import { shopWhatsAppForProduct, whatsappUrl } from "@/lib/contact";
import { SHOP } from "@/lib/site";
import { useAccount } from "@/store/account";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";

type Mode = "standard" | "custom";
type View = "details" | "quote" | "sent";

const defaultMode = (product: Product | null): Mode =>
  product && !product.allowStandard ? "custom" : "standard";

export function ProductDetails({
  product,
  initialView = "details",
  onClose,
}: {
  product: Product | null;
  /** « quote » ouvre directement le formulaire de devis sur-mesure. */
  initialView?: ProductView;
  onClose: () => void;
}) {
  const { addToCart, buyNow, setCartPanel, favorites, toggleFavorite } = useShop();
  const { account } = useAccount();
  const [mode, setMode] = useState<Mode>(defaultMode(product));
  const [view, setView] = useState<View>("details");
  const [reference, setReference] = useState<string | null>(null);
  /** Photo affichée dans la galerie (0 = la principale). */
  const [photo, setPhoto] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const favorite = product ? favorites.includes(product.id) : false;

  // Réinitialiser pendant le rendu (pas d'écran intermédiaire) quand on ouvre
  // un autre produit ou un autre écran ; une simple mise à jour du produit ne change rien.
  const openKey = product ? `${product.id}:${initialView}` : null;
  const [shownKey, setShownKey] = useState<string | null>(null);
  if (openKey !== shownKey) {
    setShownKey(openKey);
    const quote = initialView === "quote" && !!product?.allowCustom;
    setMode(quote ? "custom" : defaultMode(product));
    setView(quote ? "quote" : "details");
    setReference(null);
    setPhoto(0);
  }

  if (!product) return null;

  const photos = productPhotos(product);
  const photoCount = Math.max(1, photos.length);
  const photoIndex = Math.min(photo, photoCount - 1);
  const showPhoto = (index: number) => setPhoto((index + photoCount) % photoCount);

  const bothModes = product.allowStandard && product.allowCustom;
  const outOfStock = product.stock === "Rupture";
  const productWhatsApp = shopWhatsAppForProduct(product);
  const shopWhatsApp =
    reference && SHOP.whatsapp
      ? whatsappUrl(
          SHOP.whatsapp,
          `Bonjour, je viens d'envoyer la demande de devis ${reference} pour ${product.title} sur-mesure.`,
        )
      : null;

  const copyReference = async () => {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      toast.success("Référence copiée");
    } catch {
      toast.error("Copie impossible, notez la référence : " + reference);
    }
  };

  return (
    <Dialog
      open={!!product}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-[1.75rem] border-border bg-background p-0 shadow-float"
        aria-label={`Détails de ${product.title}`}
      >
        <div className="grid lg:grid-cols-[1.05fr_1fr]">
          <div
            className="relative min-h-[300px] overflow-hidden bg-card sm:min-h-[380px] lg:min-h-[640px]"
            onTouchStart={(event) => setTouchX(event.touches[0]?.clientX ?? null)}
            onTouchEnd={(event) => {
              const endX = event.changedTouches[0]?.clientX;
              if (touchX !== null && endX !== undefined && Math.abs(endX - touchX) > 40) {
                showPhoto(photoIndex + (endX < touchX ? 1 : -1));
              }
              setTouchX(null);
            }}
          >
            <img
              key={photos[photoIndex] ?? product.image}
              src={photos[photoIndex] ?? product.image}
              alt={
                photoCount > 1
                  ? `${product.title}, photo ${photoIndex + 1} sur ${photoCount}`
                  : product.title
              }
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="glass-panel absolute left-5 top-5 rounded-full px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-foreground">
              {product.category}
            </span>
            {photoCount > 1 && (
              <>
                <span className="glass-panel absolute right-5 top-5 rounded-full px-3 py-2 text-[10px] font-bold text-foreground">
                  {photoIndex + 1} / {photoCount}
                </span>
                <button
                  type="button"
                  onClick={() => showPhoto(photoIndex - 1)}
                  aria-label="Photo précédente"
                  className="glass-panel absolute left-4 top-1/2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-espresso hover:text-espresso-foreground"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => showPhoto(photoIndex + 1)}
                  aria-label="Photo suivante"
                  className="glass-panel absolute right-4 top-1/2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-espresso hover:text-espresso-foreground"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute inset-x-4 bottom-4 flex justify-center gap-2">
                  {photos.map((url, index) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setPhoto(index)}
                      aria-label={`Voir la photo ${index + 1}`}
                      aria-current={index === photoIndex}
                      className={cn(
                        "h-12 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 shadow-soft transition-opacity sm:h-16 sm:w-12",
                        index === photoIndex
                          ? "border-background"
                          : "border-transparent opacity-70 hover:opacity-100",
                      )}
                    >
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="p-6 sm:p-9 lg:p-10">
            {view === "sent" && reference ? (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-7 w-7" />
                </span>
                <DialogTitle className="mt-6 font-display text-4xl uppercase">
                  Demande envoyée
                </DialogTitle>
                <DialogDescription className="mt-3 max-w-sm text-sm leading-6">
                  Notre atelier étudie votre projet et vous recontacte sous 24 h ouvrées par
                  téléphone ou WhatsApp avec votre devis.
                </DialogDescription>
                <div className="mt-6 rounded-2xl border border-border bg-card px-6 py-4">
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    Votre référence
                  </p>
                  <p className="mt-1 font-display text-3xl font-bold tracking-wide">{reference}</p>
                  <button
                    type="button"
                    onClick={copyReference}
                    className="mx-auto mt-2 flex cursor-pointer items-center gap-1.5 text-[10px] font-bold text-primary hover:text-foreground"
                  >
                    <Copy className="h-3 w-3" /> Copier
                  </button>
                </div>
                {account && (
                  <Link
                    to="/compte"
                    search={{ mode: undefined }}
                    onClick={onClose}
                    className="mt-4 text-[11px] font-bold text-primary hover:text-foreground"
                  >
                    Suivre ce devis dans Mon compte →
                  </Link>
                )}
                <div className="mt-7 flex flex-wrap justify-center gap-2">
                  {shopWhatsApp && (
                    <a
                      href={shopWhatsApp}
                      target="_blank"
                      rel="noreferrer"
                      className="pill-button border border-border"
                    >
                      <MessageCircle className="h-4 w-4" /> Nous écrire sur WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="pill-button bg-espresso text-espresso-foreground"
                  >
                    Continuer ma visite
                  </button>
                </div>
              </div>
            ) : view === "quote" ? (
              <>
                <DialogTitle className="sr-only">Devis sur-mesure — {product.title}</DialogTitle>
                <DialogDescription className="sr-only">
                  Formulaire de demande de devis sur-mesure
                </DialogDescription>
                <QuoteRequestForm
                  product={product}
                  onBack={() => setView("details")}
                  onSubmitted={(ref) => {
                    setReference(ref);
                    setView("sent");
                  }}
                />
              </>
            ) : (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                  Collection {SHOP.name}
                </p>
                <DialogTitle className="mt-3 font-display text-5xl font-bold uppercase leading-none tracking-tight">
                  {product.title}
                </DialogTitle>
                <DialogDescription className="mt-5 text-sm leading-7 text-muted-foreground">
                  {product.description}
                </DialogDescription>

                {bothModes && (
                  <div
                    role="radiogroup"
                    aria-label="Type de commande"
                    className="mt-6 grid grid-cols-2 rounded-full border border-border bg-card p-1"
                  >
                    {(
                      [
                        ["standard", "Taille standard"],
                        ["custom", "Sur-mesure"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={mode === value}
                        onClick={() => setMode(value)}
                        className={cn(
                          "cursor-pointer rounded-full px-4 py-2.5 text-[11px] font-bold transition-colors",
                          mode === value
                            ? "bg-espresso text-espresso-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {mode === "standard" ? (
                  <>
                    <div className="mt-6 flex items-end justify-between gap-4 border-y border-border py-5">
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                          Prix taille standard
                        </p>
                        <p className="mt-1 text-2xl font-extrabold">{formatPrice(product.price)}</p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-3 py-1.5 text-[10px] font-bold",
                          outOfStock ? "bg-destructive/10 text-destructive" : "bg-secondary",
                        )}
                      >
                        {product.stock}
                      </span>
                    </div>
                    <div className="mt-6 space-y-4">
                      <div className="flex gap-3">
                        <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <div>
                          <p className="text-xs font-bold">Dimensions standard</p>
                          <p className="mt-1 text-xs text-muted-foreground">{product.dimensions}</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <div>
                          <p className="text-xs font-bold">Matériaux & finitions</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {product.materials.map((material) => (
                              <span
                                key={material}
                                className="rounded-full bg-card px-3 py-1.5 text-[10px] font-semibold"
                              >
                                {material}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-8 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => {
                          buyNow(product.id);
                          onClose();
                        }}
                        className="pill-button bg-primary text-primary-foreground hover:bg-espresso disabled:opacity-40"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        {outOfStock ? "Indisponible" : "Commander maintenant"}
                      </button>
                      <FavoriteButton
                        active={favorite}
                        onClick={() => toggleFavorite(product.id)}
                      />
                      {productWhatsApp && (
                        <WhatsAppSquareLink
                          href={productWhatsApp}
                          label={`Parler de ${product.title} sur WhatsApp`}
                          size="lg"
                        />
                      )}
                    </div>
                    {!outOfStock && (
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(product.id);
                          toast.success(`${product.title} ajouté au panier`, {
                            action: {
                              label: "Voir le panier",
                              onClick: () => setCartPanel("cart"),
                            },
                          });
                        }}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border px-5 py-3.5 text-xs font-bold transition-colors hover:bg-card"
                      >
                        <ShoppingBag className="h-4 w-4" /> Ajouter au panier
                      </button>
                    )}
                    {product.allowCustom && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode("custom");
                          setView("quote");
                        }}
                        className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 text-xs font-bold text-primary transition-colors hover:text-foreground"
                      >
                        Autres dimensions ? Demander un devis sur-mesure{" "}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <div className="mt-6 flex items-end justify-between gap-4 border-y border-border py-5">
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                          Sur-mesure
                        </p>
                        <p className="mt-1 text-2xl font-extrabold">Prix sur devis</p>
                      </div>
                      {startingPrice(product) && (
                        <span className="text-right text-[10px] text-muted-foreground">
                          À titre indicatif
                          <br />
                          <strong className="text-foreground">{startingPrice(product)}</strong>
                        </span>
                      )}
                    </div>
                    <ol className="mt-6 space-y-4">
                      {[
                        [
                          "Vos dimensions",
                          "Largeur, hauteur et profondeur adaptées à votre pièce.",
                        ],
                        ["Votre finition", "Chêne, noyer, laqué… choisissez votre matière."],
                        [
                          "Votre devis sous 24 h",
                          "Gratuit, par téléphone ou WhatsApp, sans engagement.",
                        ],
                      ].map(([title, text], index) => (
                        <li key={title} className="flex gap-3">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-card text-[10px] font-extrabold text-primary">
                            {index + 1}
                          </span>
                          <div>
                            <p className="text-xs font-bold">{title}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{text}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-8 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2">
                      <button
                        type="button"
                        onClick={() => setView("quote")}
                        className="pill-button bg-primary text-primary-foreground hover:bg-espresso"
                      >
                        <PencilRuler className="h-4 w-4" /> Demander mon devis
                      </button>
                      <FavoriteButton
                        active={favorite}
                        onClick={() => toggleFavorite(product.id)}
                      />
                      {productWhatsApp && (
                        <WhatsAppSquareLink
                          href={productWhatsApp}
                          label={`Parler de ${product.title} sur WhatsApp`}
                          size="lg"
                        />
                      )}
                    </div>
                  </>
                )}
                <p className="mt-5 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5" /> Garantie 5 ans · Livraison et installation
                </p>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FavoriteButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={active ? "Retirer des favoris" : "Ajouter aux favoris"}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-border",
        active && "border-primary bg-primary text-primary-foreground",
      )}
    >
      <Heart className={cn("h-4 w-4", active && "fill-current")} />
    </button>
  );
}
