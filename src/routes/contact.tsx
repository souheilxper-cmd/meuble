import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & devis sur mesure — Maison Nūr" },
      {
        name: "description",
        content:
          "Parlez de votre projet de mobilier ou d'agencement à notre atelier. Réponse sous 24 heures ouvrées.",
      },
      { property: "og:title", content: "Votre projet sur mesure avec Maison Nūr" },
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
  const { createInquiry } = useShop();
  const [reference, setReference] = useState<string | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const inquiry = createInquiry(
      {
        name: String(data.get("name")),
        email: String(data.get("email")),
        phone: String(data.get("phone")),
        address: String(data.get("city")),
      },
      `${String(data.get("project"))} — Budget : ${String(data.get("budget"))} — ${String(data.get("message"))}`,
    );
    setReference(inquiry.id);
    form.reset();
  };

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
                href="tel:+21671000000"
                className="flex items-center gap-4 text-xs font-bold hover:text-primary"
              >
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <Phone className="h-4 w-4" />
                </span>
                +216 71 000 000
              </a>
              <a
                href="mailto:bonjour@maisonnur.tn"
                className="flex items-center gap-4 text-xs font-bold hover:text-primary"
              >
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <Mail className="h-4 w-4" />
                </span>
                bonjour@maisonnur.tn
              </a>
              <p className="flex items-center gap-4 text-xs font-bold">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <MapPin className="h-4 w-4" />
                </span>
                Route de La Marsa, Tunis
              </p>
              <p className="flex items-center gap-4 text-xs font-bold">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary">
                  <Clock3 className="h-4 w-4" />
                </span>
                Lun–Sam · 9 h à 18 h
              </p>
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
                <form onSubmit={submit} className="mt-8 grid gap-5 sm:grid-cols-2">
                  <label className="text-[10px] font-bold">
                    Nom complet *
                    <Input
                      name="name"
                      required
                      placeholder="Votre nom"
                      className="mt-2 h-12 rounded-xl bg-background"
                    />
                  </label>
                  <label className="text-[10px] font-bold">
                    Téléphone *
                    <Input
                      name="phone"
                      required
                      type="tel"
                      placeholder="+216 ..."
                      className="mt-2 h-12 rounded-xl bg-background"
                    />
                  </label>
                  <label className="text-[10px] font-bold sm:col-span-2">
                    E-mail *
                    <Input
                      name="email"
                      required
                      type="email"
                      placeholder="vous@exemple.tn"
                      className="mt-2 h-12 rounded-xl bg-background"
                    />
                  </label>
                  <label className="text-[10px] font-bold">
                    Ville
                    <Input
                      name="city"
                      placeholder="Tunis"
                      className="mt-2 h-12 rounded-xl bg-background"
                    />
                  </label>
                  <label className="text-[10px] font-bold">
                    Budget indicatif
                    <select name="budget" className="admin-field mt-2 cursor-pointer">
                      <option>À définir ensemble</option>
                      <option>Moins de 3 000 DT</option>
                      <option>3 000 – 8 000 DT</option>
                      <option>8 000 – 15 000 DT</option>
                      <option>Plus de 15 000 DT</option>
                    </select>
                  </label>
                  <label className="text-[10px] font-bold sm:col-span-2">
                    Votre projet *
                    <select name="project" required className="admin-field mt-2 cursor-pointer">
                      <option value="">Choisir un univers</option>
                      <option>Cuisine</option>
                      <option>Porte d'entrée</option>
                      <option>Chambre</option>
                      <option>Dressing</option>
                      <option>Table TV</option>
                      <option>Projet complet / autre</option>
                    </select>
                  </label>
                  <label className="text-[10px] font-bold sm:col-span-2">
                    Quelques détails
                    <Textarea
                      name="message"
                      placeholder="Dimensions, matériaux, ambiance souhaitée, délai..."
                      className="mt-2 min-h-32 rounded-xl bg-background"
                    />
                  </label>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="pill-button w-full bg-primary text-primary-foreground hover:bg-espresso sm:w-auto"
                    >
                      Envoyer ma demande <ArrowRight className="h-4 w-4" />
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
