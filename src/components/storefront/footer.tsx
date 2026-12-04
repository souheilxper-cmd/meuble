import { ArrowUpRight, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="mt-24 bg-espresso text-espresso-foreground">
      <div className="section-shell grid gap-12 py-14 md:grid-cols-[1.4fr_0.7fr_0.8fr] lg:py-20">
        <div>
          <Logo light />
          <p className="mt-6 max-w-sm text-xs leading-6 text-espresso-foreground/60">
            Mobilier contemporain et agencement sur mesure, dessinés et fabriqués en Tunisie pour
            des intérieurs qui durent.
          </p>
          <a
            href="mailto:bonjour@maisonnur.tn"
            className="pill-button mt-7 bg-espresso-foreground text-espresso hover:bg-sand"
          >
            Parler de votre projet <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-espresso-foreground/50">
            Navigation
          </h3>
          <div className="mt-5 flex flex-col items-start gap-3 text-xs font-semibold">
            <Link
              to="/catalogue"
              search={{ category: undefined, q: undefined }}
              className="hover:text-sand"
            >
              Catalogue
            </Link>
            <Link to="/collections" className="hover:text-sand">
              Collections
            </Link>
            <Link to="/a-propos" className="hover:text-sand">
              Notre atelier
            </Link>
            <Link to="/contact" className="hover:text-sand">
              Demander un devis
            </Link>
            <Link to="/admin" className="hover:text-sand">
              Espace administrateur
            </Link>
          </div>
        </div>
        <div>
          <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-espresso-foreground/50">
            Nous rencontrer
          </h3>
          <div className="mt-5 space-y-4 text-xs text-espresso-foreground/70">
            <p className="flex items-start gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-sand" />
              Zone d'activités, Route de La Marsa
              <br />
              Tunis, Tunisie
            </p>
            <a href="tel:+21671000000" className="flex items-center gap-3 hover:text-sand">
              <Phone className="h-4 w-4 text-sand" />
              +216 71 000 000
            </a>
            <a
              href="mailto:bonjour@maisonnur.tn"
              className="flex items-center gap-3 hover:text-sand"
            >
              <Mail className="h-4 w-4 text-sand" />
              bonjour@maisonnur.tn
            </a>
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 hover:text-sand"
            >
              <Instagram className="h-4 w-4 text-sand" />
              @maisonnur
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-espresso-foreground/10">
        <div className="section-shell flex flex-col gap-2 py-5 text-[9px] text-espresso-foreground/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Maison Nūr. Tous droits réservés.</p>
          <p>Mobilier pensé avec soin · Fabriqué avec précision</p>
        </div>
      </div>
    </footer>
  );
}
