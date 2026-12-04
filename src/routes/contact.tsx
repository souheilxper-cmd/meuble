import { useId, useRef, useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, Loader2, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { FacebookIcon, InstagramIcon } from "@/components/icons/social-icons";
import { WhatsAppIcon } from "@/components/icons/whatsapp-icon";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldProps, focusFirstError } from "@/components/field";
import { CATEGORIES } from "@/data/products";
import { QUOTE_BUDGETS } from "@/data/orders";
import { contactSchema, parseForm, type FieldErrors } from "@/lib/forms";
import { telUrl, whatsappUrl } from "@/lib/contact";
import { SHOP } from "@/lib/site";
import { useAccount } from "@/store/account";
import { useShop } from "@/store/shop";
export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & devis sur mesure — BS Meuble" },
      {
        name: "description",
        content:
          "Parlez de votre projet de mobilier ou d'agencement à notre atelier. Réponse sous 24 heures ouvrées.",
      },
      { property: "og:title", content: "Votre projet sur mesure avec BS Meuble" },
      {
        property: "og:description",
        content: "Une envie, des dimensions, un intérieur à transformer ? Parlons-en.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { submitQuote } = useShop();
  const { account } = useAccount();
  const profile = account?.profile;
  const prefix = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const shopWhatsApp = SHOP.whatsapp
    ? whatsappUrl(SHOP.whatsapp, "Bonjour, j'aimerais parler d'un projet sur-mesure.")
    : null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const result = parseForm(contactSchema, form);
    if (!result.data) {
      setErrors(result.errors);
      focusFirstError(formRef.current);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { data } = result;
    try {
      const ref = await submitQuote({
        source: "contact",
        productId: null,
        productCategory: data.project,
        widthCm: null,
        heightCm: null,
        depthCm: null,
        material: null,
        budget: data.budget,
        notes: data.message,
        customer: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          city: data.city,
          address: null,
        },
      });
      setReference(ref);
      form.reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Envoi impossible, réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const props = (name: string) => fieldProps(prefix, name, errors);
  const inputClass = "h-12 rounded-xl bg-background";

  return (
    <StorefrontShell>
      <section className="section-shell pt-8 sm:pt-12">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div className="lg:sticky lg:top-32">
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary">
              Parlons de votre intérieur
            </p>
            <h1 className="display-title mt-6 text-7xl sm:text-9xl">
              Un projet ?<br />
              <span className="text-primary">Dessinons-le.</span>
            </h1>
            <p className="mt-7 max-w-md text-xs leading-6 text-muted-foreground">
              Quelques lignes suffisent pour commencer. Notre équipe vous répond sous 24 h ouvrées
              et vous accompagne de l'esquisse à l'installation.
            </p>
            <div className="mt-10 space-y-5">
              <a
                href={telUrl(SHOP.phone)}
                className="flex items-center gap-4 text-xs font-bold hover:text-primary"
              >
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <Phone className="h-4 w-4" />
                </span>
                {SHOP.phoneDisplay}
              </a>
              <a
                href={`mailto:${SHOP.email}`}
                className="flex items-center gap-4 text-xs font-bold hover:text-primary"
              >
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <Mail className="h-4 w-4" />
                </span>
                {SHOP.email}
              </a>
              <p className="flex items-center gap-4 text-xs font-bold">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <MapPin className="h-4 w-4" />
                </span>
                {SHOP.area}
              </p>
              <p className="flex items-center gap-4 text-xs font-bold">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <Clock3 className="h-4 w-4" />
                </span>
                {SHOP.hours}
              </p>
              {shopWhatsApp && (
                <a
                  href={shopWhatsApp}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-4 text-xs font-bold hover:text-primary"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#25D366] text-white">
                    <WhatsAppIcon className="h-[18px] w-[18px]" />
                  </span>
                  Écrire sur WhatsApp
                </a>
              )}
            </div>
            <div className="mt-8 flex items-center gap-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Suivez-nous
              </span>
              <a
                href={SHOP.social.facebook}
                target="_blank"
                rel="noreferrer"
                aria-label={`${SHOP.name} sur Facebook`}
                className="grid h-10 w-10 place-items-center rounded-full border border-border transition-colors hover:border-primary hover:text-primary"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
              <a
                href={SHOP.social.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label={`${SHOP.name} sur Instagram (${SHOP.social.instagramHandle})`}
                className="grid h-10 w-10 place-items-center rounded-full border border-border transition-colors hover:border-primary hover:text-primary"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
            </div>
          </div>
          <div className="rounded-[1.75rem] bg-card p-6 sm:p-10 lg:p-12">
            {reference ? (
              <div className="flex min-h-[540px] flex-col items-center justify-center text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-7 w-7" />
                </span>
                <h2 className="display-title mt-6 text-5xl">
                  Votre projet est entre de bonnes mains.
                </h2>
                <p className="mt-5 max-w-md text-xs leading-6 text-muted-foreground">
                  Votre demande <strong className="text-foreground">{reference}</strong> est
                  enregistrée. Un membre de l'atelier vous contactera sous 24 h ouvrées.
                </p>
                {account && (
                  <Link
                    to="/compte"
                    search={{ mode: undefined }}
                    className="mt-4 text-[11px] font-bold text-primary hover:text-foreground"
                  >
                    Suivre ma demande dans Mon compte →
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setReference(null)}
                  className="pill-button mt-8 border border-border"
                >
                  Envoyer une autre demande
                </button>
              </div>
            ) : (
              <>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
                  Demande de devis gratuit
                </p>
                <h2 className="mt-3 text-2xl font-extrabold tracking-tight">
                  Faisons connaissance
                </h2>
                <form
                  // Remonté quand le compte se charge, pour pré-remplir les coordonnées.
                  key={account?.id ?? "visiteur"}
                  ref={formRef}
                  onSubmit={submit}
                  noValidate
                  className="mt-8 grid gap-5 sm:grid-cols-2"
                >
                  <Field prefix={prefix} name="name" label="Nom complet *" errors={errors}>
                    <Input
                      {...props("name")}
                      defaultValue={profile?.name}
                      autoComplete="name"
                      placeholder="Votre nom"
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    prefix={prefix}
                    name="phone"
                    label="Téléphone / WhatsApp *"
                    errors={errors}
                  >
                    <Input
                      {...props("phone")}
                      defaultValue={profile?.phone}
                      type="tel"
                      autoComplete="tel"
                      placeholder="+216 ..."
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    prefix={prefix}
                    name="email"
                    label="E-mail (facultatif)"
                    errors={errors}
                    className="sm:col-span-2"
                  >
                    <Input
                      {...props("email")}
                      defaultValue={account?.email}
                      type="email"
                      autoComplete="email"
                      placeholder="vous@exemple.tn"
                      className={inputClass}
                    />
                  </Field>
                  <Field prefix={prefix} name="city" label="Ville" errors={errors}>
                    <Input
                      {...props("city")}
                      defaultValue={profile?.city}
                      autoComplete="address-level2"
                      placeholder="Tunis"
                      className={inputClass}
                    />
                  </Field>
                  <Field prefix={prefix} name="budget" label="Budget indicatif" errors={errors}>
                    <select {...props("budget")} className="admin-field h-12 cursor-pointer">
                      {QUOTE_BUDGETS.map((budget) => (
                        <option key={budget}>{budget}</option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    prefix={prefix}
                    name="project"
                    label="Votre projet *"
                    errors={errors}
                    className="sm:col-span-2"
                  >
                    <select
                      {...props("project")}
                      defaultValue=""
                      className="admin-field h-12 cursor-pointer"
                    >
                      <option value="">Choisir un univers</option>
                      {CATEGORIES.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                      <option>Projet complet / autre</option>
                    </select>
                  </Field>
                  <Field
                    prefix={prefix}
                    name="message"
                    label="Quelques détails"
                    errors={errors}
                    className="sm:col-span-2"
                  >
                    <Textarea
                      {...props("message")}
                      placeholder="Dimensions, matériaux, ambiance souhaitée, délai..."
                      className="min-h-32 rounded-xl bg-background"
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="pill-button w-full bg-primary text-primary-foreground hover:bg-espresso disabled:opacity-60 sm:w-auto"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…
                        </>
                      ) : (
                        <>
                          Envoyer ma demande <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                    <p className="mt-4 text-[9px] leading-4 text-muted-foreground">
                      En envoyant ce formulaire, vous acceptez d'être contacté au sujet de votre
                      projet.
                    </p>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
