import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Hammer, Leaf, Ruler } from "lucide-react";
import { StorefrontShell } from "@/components/storefront/storefront-shell";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "Notre atelier — Maison Nūr" },
      {
        name: "description",
        content:
          "Rencontrez l'atelier Maison Nūr : dessin, menuiserie, matériaux nobles et installation sur mesure en Tunisie.",
      },
      { property: "og:title", content: "Le savoir-faire Maison Nūr" },
      {
        property: "og:description",
        content: "Des meubles dessinés avec intention et fabriqués avec précision en Tunisie.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <StorefrontShell>
      <section className="section-shell pt-8 sm:pt-12">
        <div className="relative min-h-[560px] overflow-hidden rounded-[1.75rem] bg-espresso text-espresso-foreground">
          <img
            src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=88"
            alt="Intérieur réalisé par l'atelier Maison Nūr"
            className="absolute inset-0 h-full w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-7 sm:p-12 lg:p-16">
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-sand">
              L'atelier · Tunis
            </p>
            <h1 className="display-title mt-5 max-w-4xl text-7xl sm:text-9xl">
              La précision
              <br />
              comme signature.
            </h1>
            <p className="mt-6 max-w-xl text-xs leading-6 text-espresso-foreground/70">
              Nous créons du mobilier qui trouve naturellement sa place chez vous — et qui la garde
              pour longtemps.
            </p>
          </div>
        </div>
      </section>
      <section className="section-shell grid gap-12 py-24 lg:grid-cols-[0.8fr_1.2fr] lg:py-32">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
            Notre philosophie
          </p>
          <h2 className="display-title mt-5 text-6xl sm:text-7xl">
            Moins,
            <br />
            mais mieux.
          </h2>
        </div>
        <div>
          <p className="text-lg font-medium leading-9 tracking-tight sm:text-2xl sm:leading-10">
            Nous croyons qu'un intérieur réussi ne se remplit pas : il se compose. Une belle
            matière, une proportion juste et un usage bien pensé suffisent à transformer une pièce.
          </p>
          <p className="mt-7 max-w-2xl text-xs leading-7 text-muted-foreground">
            Maison Nūr réunit designers, menuisiers et poseurs autour d'une même exigence. Nous
            dessinons chaque projet dans son contexte, sélectionnons les matériaux pour leur beauté
            et leur tenue dans le temps, puis fabriquons localement avec un contrôle attentif de
            chaque détail.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-border pt-8">
            <div>
              <strong className="font-display text-4xl">12+</strong>
              <p className="mt-1 text-[9px] text-muted-foreground">années d'expérience</p>
            </div>
            <div>
              <strong className="font-display text-4xl">350</strong>
              <p className="mt-1 text-[9px] text-muted-foreground">projets livrés</p>
            </div>
            <div>
              <strong className="font-display text-4xl">5 ans</strong>
              <p className="mt-1 text-[9px] text-muted-foreground">de garantie</p>
            </div>
          </div>
        </div>
      </section>
      <section className="section-shell grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Compass,
            title: "Dessiner juste",
            text: "Un projet commence par vos usages, votre espace et votre manière de vivre.",
          },
          {
            icon: Leaf,
            title: "Choisir durable",
            text: "Des bois sélectionnés, des finitions responsables et des pièces réparables.",
          },
          {
            icon: Hammer,
            title: "Fabriquer local",
            text: "Un atelier intégré en Tunisie pour maîtriser qualité, délais et ajustements.",
          },
          {
            icon: Ruler,
            title: "Poser au millimètre",
            text: "Nos équipes assurent la livraison, l'installation et le suivi après votre projet.",
          },
        ].map((item, index) => (
          <article key={item.title} className="rounded-[1.5rem] bg-card p-6">
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-background text-primary">
                <item.icon className="h-5 w-5" />
              </span>
              <span className="text-[9px] font-bold text-muted-foreground">0{index + 1}</span>
            </div>
            <h3 className="mt-7 text-sm font-extrabold">{item.title}</h3>
            <p className="mt-3 text-[11px] leading-5 text-muted-foreground">{item.text}</p>
          </article>
        ))}
      </section>
      <section className="section-shell mt-24">
        <div className="rounded-[1.75rem] bg-sand px-7 py-12 text-espresso sm:px-12 lg:flex lg:items-center lg:justify-between">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
              Et si nous parlions de chez vous ?
            </p>
            <h2 className="display-title mt-4 text-5xl sm:text-6xl">Votre projet commence ici.</h2>
          </div>
          <Link
            to="/contact"
            className="pill-button mt-8 bg-espresso text-espresso-foreground lg:mt-0"
          >
            Prendre rendez-vous <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </StorefrontShell>
  );
}
