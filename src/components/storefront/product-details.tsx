import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  Heart,
  Maximize2,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice, type Product } from "@/data/products";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";

export function ProductDetails({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const { addToCart, createQuote, favorites, toggleFavorite } = useShop();
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const favorite = product ? favorites.includes(product.id) : false;

  useEffect(() => {
    setQuoteOpen(false);
    setSent(false);
  }, [product?.id]);

  if (!product) return null;

  const submitQuote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    createQuote(
      product,
      {
        name: String(data.get("name")),
        email: String(data.get("email")),
        phone: String(data.get("phone")),
        address: String(data.get("address")),
      },
      `${String(data.get("dimensions"))} — ${String(data.get("notes"))}`,
    );
    setSent(true);
    toast.success("Votre demande de devis a bien été enregistrée");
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
          <div className="relative min-h-[300px] overflow-hidden bg-card lg:min-h-[640px]">
            <img
              src={product.image}
              alt={product.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="glass-panel absolute left-5 top-5 rounded-full px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-foreground">
              {product.category}
            </span>
          </div>
          <div className="p-6 sm:p-9 lg:p-10">
            {!quoteOpen ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                  Collection Maison Nūr
                </p>
                <DialogTitle className="mt-3 font-display text-5xl font-bold uppercase leading-none tracking-tight">
                  {product.title}
                </DialogTitle>
                <DialogDescription className="mt-5 text-sm leading-7 text-muted-foreground">
                  {product.description}
                </DialogDescription>
                <div className="mt-6 flex items-end justify-between gap-4 border-y border-border py-5">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      À partir de
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">{formatPrice(product.price)}</p>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1.5 text-[10px] font-bold">
                    {product.stock}
                  </span>
                </div>
                <div className="mt-6 space-y-4">
                  <div className="flex gap-3">
                    <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-bold">Dimensions</p>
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
                  <div className="flex gap-3">
                    <Maximize2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs font-bold">Personnalisation</p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        Dimensions, teintes et finitions adaptées à votre intérieur.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-8 grid grid-cols-[1fr_auto] gap-2">
                  <button
                    type="button"
                    disabled={product.stock === "Rupture"}
                    onClick={() => {
                      addToCart(product.id);
                      toast.success(`${product.title} ajouté au panier`);
                    }}
                    className="pill-button bg-primary text-primary-foreground hover:bg-espresso disabled:opacity-40"
                  >
                    <ShoppingBag className="h-4 w-4" /> Ajouter au panier
                  </button>
                  <button
                    type="button"
                    aria-label="Ajouter aux favoris"
                    onClick={() => toggleFavorite(product.id)}
                    className={cn(
                      "grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-border",
                      favorite && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    <Heart className={cn("h-4 w-4", favorite && "fill-current")} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setQuoteOpen(true)}
                  className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border px-5 py-3.5 text-xs font-bold transition-colors hover:bg-card"
                >
                  Commander sur mesure / Demander un devis <ArrowRight className="h-4 w-4" />
                </button>
                <p className="mt-5 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5" /> Garantie 5 ans · Livraison et installation
                </p>
              </>
            ) : sent ? (
              <div className="flex h-full min-h-[400px] flex-col items-center justify-center text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-7 w-7" />
                </span>
                <DialogTitle className="mt-6 font-display text-4xl uppercase">
                  Demande envoyée
                </DialogTitle>
                <DialogDescription className="mt-4 max-w-sm text-sm leading-6">
                  Notre atelier vous contactera sous 24 h ouvrées pour affiner votre projet et
                  établir votre devis.
                </DialogDescription>
                <button
                  type="button"
                  onClick={onClose}
                  className="pill-button mt-8 bg-espresso text-espresso-foreground"
                >
                  Continuer ma visite
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setQuoteOpen(false)}
                  className="cursor-pointer text-[11px] font-bold text-muted-foreground hover:text-primary"
                >
                  ← Retour au produit
                </button>
                <DialogTitle className="mt-5 font-display text-4xl uppercase">
                  Votre projet sur mesure
                </DialogTitle>
                <DialogDescription className="mt-3 text-xs leading-5">
                  Parlez-nous de vos envies pour {product.title}. Réponse de notre atelier sous 24 h
                  ouvrées.
                </DialogDescription>
                <form onSubmit={submitQuote} className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Input
                    name="name"
                    required
                    placeholder="Nom complet *"
                    className="h-11 rounded-xl bg-card"
                  />
                  <Input
                    name="phone"
                    required
                    type="tel"
                    placeholder="Téléphone *"
                    className="h-11 rounded-xl bg-card"
                  />
                  <Input
                    name="email"
                    required
                    type="email"
                    placeholder="E-mail *"
                    className="h-11 rounded-xl bg-card sm:col-span-2"
                  />
                  <Input
                    name="address"
                    placeholder="Ville"
                    className="h-11 rounded-xl bg-card sm:col-span-2"
                  />
                  <Input
                    name="dimensions"
                    required
                    placeholder="Dimensions souhaitées *"
                    className="h-11 rounded-xl bg-card sm:col-span-2"
                  />
                  <Textarea
                    name="notes"
                    placeholder="Finitions, contraintes, délai..."
                    className="min-h-24 rounded-xl bg-card sm:col-span-2"
                  />
                  <button
                    type="submit"
                    className="pill-button bg-primary text-primary-foreground sm:col-span-2"
                  >
                    Envoyer ma demande <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
