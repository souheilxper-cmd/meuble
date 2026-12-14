import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Loader2, Ruler } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldProps, focusFirstError } from "@/components/field";
import { WOOD_FINISHES } from "@/data/orders";
import { hasStandardSize, type Product } from "@/data/products";
import { parseForm, parseStandardDimensions, quoteFormSchema, type FieldErrors } from "@/lib/forms";
import { useAccount } from "@/store/account";
import { useShop } from "@/store/shop";

const inputClass = "h-11 rounded-xl bg-card";

/** Formulaire de demande de devis sur-mesure, pré-rempli avec le produit. */
export function QuoteRequestForm({
  product,
  onBack,
  onSubmitted,
}: {
  product: Product;
  onBack: () => void;
  onSubmitted: (reference: string) => void;
}) {
  const { submitQuote } = useShop();
  const { account } = useAccount();
  const profile = account?.profile;
  const prefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const standard = parseStandardDimensions(product.dimensions);
  // Une porte n'a pas de profondeur utile à demander au client.
  const depthRequired = product.category !== "Porte d'entrée";
  const defaultFinish = WOOD_FINISHES.find((finish) =>
    product.materials.some((material) => finish.toLowerCase().startsWith(material.toLowerCase())),
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseForm(quoteFormSchema({ depthRequired }), event.currentTarget);
    if (!result.data) {
      setErrors(result.errors);
      focusFirstError(formRef.current);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { data } = result;
    try {
      const reference = await submitQuote({
        source: "produit",
        productId: product.id,
        productCategory: product.category,
        widthCm: data.width,
        heightCm: data.height,
        depthCm: data.depth,
        material: data.material,
        budget: null,
        notes: data.notes,
        customer: {
          name: data.name,
          phone: data.phone,
          city: data.city,
          email: data.email,
          address: null,
        },
      });
      onSubmitted(reference);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible, réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const props = (name: string) => fieldProps(prefix, name, errors);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour au produit
      </button>
      <h2 className="mt-5 font-display text-4xl uppercase leading-none">Votre projet sur-mesure</h2>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Indiquez vos dimensions et votre finition : notre atelier vous répond sous 24 h ouvrées avec
        un devis gratuit.
      </p>

      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-card p-3">
        <img src={product.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-widest text-primary">
            Modèle de référence · {product.category}
          </p>
          <p className="truncate text-sm font-extrabold">{product.title}</p>
          {hasStandardSize(product) && (
            <p className="truncate text-[10px] text-muted-foreground">
              Standard : {product.dimensions}
            </p>
          )}
        </div>
      </div>

      <form ref={formRef} onSubmit={submit} noValidate className="mt-6 space-y-6">
        <fieldset className="space-y-3">
          <legend className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
            <Ruler className="h-3.5 w-3.5 text-primary" /> Dimensions souhaitées (cm)
          </legend>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ["width", "Largeur *", standard.width],
                ["height", "Hauteur *", standard.height],
                ["depth", depthRequired ? "Profondeur *" : "Profondeur", standard.depth],
              ] as const
            ).map(([name, label, value]) => (
              <Field key={name} prefix={prefix} name={name} label={label} errors={errors}>
                <Input
                  {...props(name)}
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={2000}
                  step={0.5}
                  defaultValue={value}
                  placeholder="cm"
                  className={inputClass}
                />
              </Field>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            prefix={prefix}
            name="material"
            label="Bois / finition *"
            errors={errors}
            className="sm:col-span-2"
          >
            <select
              {...props("material")}
              defaultValue={defaultFinish ?? ""}
              className="admin-field h-11 cursor-pointer"
            >
              <option value="">Choisir une finition</option>
              {WOOD_FINISHES.map((finish) => (
                <option key={finish}>{finish}</option>
              ))}
            </select>
          </Field>
          <Field
            prefix={prefix}
            name="notes"
            label="Description du projet"
            errors={errors}
            hint="Configuration, teinte, poignées, contraintes de la pièce, délai souhaité…"
            className="sm:col-span-2"
          >
            <Textarea {...props("notes")} className="min-h-24 rounded-xl bg-card" />
          </Field>
        </div>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-[10px] font-bold uppercase tracking-widest">
            Vos coordonnées
          </legend>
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
          <Field prefix={prefix} name="email" label="E-mail (facultatif)" errors={errors}>
            <Input
              {...props("email")}
              defaultValue={account?.email}
              type="email"
              autoComplete="email"
              className={inputClass}
            />
          </Field>
        </fieldset>

        <div>
          <button
            type="submit"
            disabled={submitting}
            className="pill-button w-full bg-primary text-primary-foreground hover:bg-espresso disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…
              </>
            ) : (
              <>
                Envoyer ma demande de devis <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
          <p className="mt-3 text-center text-[9px] leading-4 text-muted-foreground">
            Devis gratuit et sans engagement. Vos coordonnées servent uniquement à vous recontacter
            au sujet de ce projet.
          </p>
        </div>
      </form>
    </div>
  );
}
