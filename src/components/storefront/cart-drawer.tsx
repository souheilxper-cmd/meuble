import { useId, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Loader2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldProps, focusFirstError } from "@/components/field";
import { formatPrice } from "@/data/products";
import { checkoutSchema, parseForm, type FieldErrors } from "@/lib/forms";
import { useAccount } from "@/store/account";
import { useShop } from "@/store/shop";

const inputClass = "h-12 rounded-xl bg-card";

/** Panier et validation de commande ; ouvert par l'en-tête ou par « Commander » sur un produit. */
export function CartDrawer() {
  const { cart, products, updateQuantity, removeFromCart, placeOrder, cartPanel, setCartPanel } =
    useShop();
  const { account } = useAccount();
  const profile = account?.profile;
  const prefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  // Dernier écran ouvert : on le garde affiché pendant l'animation de fermeture.
  const [shown, setShown] = useState<"cart" | "checkout">("cart");
  if (cartPanel !== "closed" && cartPanel !== shown) setShown(cartPanel);
  const [reference, setReference] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    return product ? [{ ...line, product }] : [];
  });
  const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);

  const close = (value: boolean) => {
    if (value) return;
    setCartPanel("closed");
    window.setTimeout(() => {
      setReference(null);
      setErrors({});
    }, 250);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseForm(checkoutSchema, event.currentTarget);
    if (!result.data) {
      setErrors(result.errors);
      focusFirstError(formRef.current);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { data } = result;
    try {
      const ref = await placeOrder({
        customer: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          city: data.city,
          address: data.address,
        },
        notes: data.notes,
      });
      setReference(ref);
      toast.success("Votre commande est enregistrée");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Commande impossible, réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const props = (name: string) => fieldProps(prefix, name, errors);

  return (
    <Sheet open={cartPanel !== "closed"} onOpenChange={close}>
      <SheetContent className="flex w-full flex-col border-border bg-background p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-6 py-6 text-left">
          <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary">
            Votre sélection
          </p>
          <SheetTitle className="font-display text-4xl uppercase">Mon panier</SheetTitle>
          <SheetDescription>
            {lines.length
              ? `${lines.length} article${lines.length > 1 ? "s" : ""} dans votre sélection`
              : "Votre sélection vous attend"}
          </SheetDescription>
        </SheetHeader>
        {reference ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground">
              <Check className="h-7 w-7" />
            </span>
            <h3 className="mt-6 font-display text-4xl uppercase">Merci !</h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Commande <strong className="text-foreground">{reference}</strong> enregistrée. Notre
              équipe vous appelle pour confirmer la livraison. Paiement à la livraison.
            </p>
            {account && (
              <Link
                to="/compte"
                search={{ mode: undefined }}
                onClick={() => close(false)}
                className="mt-4 text-[11px] font-bold text-primary hover:text-foreground"
              >
                Suivre ma commande dans Mon compte →
              </Link>
            )}
            <button
              type="button"
              onClick={() => close(false)}
              className="pill-button mt-7 bg-espresso text-espresso-foreground"
            >
              Retour à la boutique
            </button>
          </div>
        ) : shown === "checkout" && lines.length ? (
          <form
            ref={formRef}
            onSubmit={submit}
            noValidate
            className="flex flex-1 flex-col overflow-y-auto px-6 py-6"
          >
            <button
              type="button"
              onClick={() => setCartPanel("cart")}
              className="self-start cursor-pointer text-[11px] font-bold text-muted-foreground hover:text-primary"
            >
              ← Modifier le panier
            </button>
            <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card/60">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="flex items-center gap-3 px-3 py-2.5">
                  <img src={product.image} alt="" className="h-11 w-11 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold">{product.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      Quantité {quantity} · taille standard
                    </p>
                  </div>
                  <p className="shrink-0 text-xs font-extrabold">
                    {formatPrice(product.price * quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <h3 className="mt-6 text-xl font-extrabold">Vos coordonnées</h3>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Nous vous contactons pour valider la livraison et l'installation.
            </p>
            {!account && (
              <p className="mt-3 rounded-xl bg-card px-4 py-3 text-[11px] leading-5 text-muted-foreground">
                Vous avez un compte ?{" "}
                <Link
                  to="/compte"
                  search={{ mode: undefined }}
                  onClick={() => close(false)}
                  className="font-bold text-primary hover:text-foreground"
                >
                  Connectez-vous
                </Link>{" "}
                pour pré-remplir ce formulaire et suivre votre commande.
              </p>
            )}
            <div className="mt-6 grid gap-4">
              <Field prefix={prefix} name="name" label="Nom complet *" errors={errors}>
                <Input
                  {...props("name")}
                  defaultValue={profile?.name}
                  autoComplete="name"
                  className={inputClass}
                />
              </Field>
              <Field prefix={prefix} name="phone" label="Téléphone / WhatsApp *" errors={errors}>
                <Input
                  {...props("phone")}
                  defaultValue={profile?.phone}
                  type="tel"
                  autoComplete="tel"
                  placeholder="+216 ..."
                  className={inputClass}
                />
              </Field>
              <Field prefix={prefix} name="city" label="Ville *" errors={errors}>
                <Input
                  {...props("city")}
                  defaultValue={profile?.city}
                  autoComplete="address-level2"
                  className={inputClass}
                />
              </Field>
              <Field prefix={prefix} name="address" label="Adresse de livraison *" errors={errors}>
                <Input
                  {...props("address")}
                  defaultValue={profile?.address}
                  autoComplete="street-address"
                  className={inputClass}
                />
              </Field>
              <Field prefix={prefix} name="email" label="E-mail (facultatif)" errors={errors}>
                <Input
                  {...props("email")}
                  defaultValue={account?.email}
                  type="email"
                  autoComplete="email"
                  className={inputClass}
                />
              </Field>
              <Field prefix={prefix} name="notes" label="Précisions (facultatif)" errors={errors}>
                <Textarea
                  {...props("notes")}
                  placeholder="Étage, accès, créneau préféré…"
                  className="min-h-20 rounded-xl bg-card"
                />
              </Field>
            </div>
            <div className="mt-auto pt-8">
              <div className="mb-4 flex justify-between text-sm font-bold">
                <span>Total estimé</span>
                <span>{formatPrice(total)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="pill-button w-full bg-primary text-primary-foreground disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…
                  </>
                ) : (
                  <>
                    Confirmer la commande <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-[9px] text-muted-foreground">
                Aucun paiement en ligne · paiement à la livraison après confirmation.
              </p>
            </div>
          </form>
        ) : lines.length ? (
          <>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              {lines.map(({ product, quantity }) => (
                <div key={product.id} className="grid grid-cols-[80px_minmax(0,1fr)] gap-4">
                  <img src={product.image} alt="" className="h-24 w-20 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{product.title}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {product.category} · taille standard
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Retirer ${product.title}`}
                        onClick={() => removeFromCart(product.id)}
                        className="cursor-pointer text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <div className="flex items-center rounded-full border border-border">
                        <button
                          type="button"
                          aria-label="Diminuer la quantité"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="grid h-7 w-7 cursor-pointer place-items-center"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-[11px] font-bold">{quantity}</span>
                        <button
                          type="button"
                          aria-label="Augmenter la quantité"
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          className="grid h-7 w-7 cursor-pointer place-items-center"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="text-xs font-extrabold">
                        {formatPrice(product.price * quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-border bg-card/60 p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Sous-total</span>
                <span className="text-lg font-extrabold">{formatPrice(total)}</span>
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                Livraison et installation calculées selon votre adresse.
              </p>
              <button
                type="button"
                onClick={() => setCartPanel("checkout")}
                className="pill-button mt-5 w-full bg-primary text-primary-foreground"
              >
                Passer la commande <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-card text-muted-foreground">
              <ShoppingBag className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-lg font-extrabold">Votre panier est vide</h3>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Découvrez nos pièces et composez un intérieur qui vous ressemble.
            </p>
            <button
              type="button"
              onClick={() => close(false)}
              className="pill-button mt-6 bg-espresso text-espresso-foreground"
            >
              Découvrir le catalogue
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
