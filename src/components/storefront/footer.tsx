import { ArrowUpRight, Clock3, Mail, MapPin, Phone, ShieldCheck, Truck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Logo } from "./logo";
import { FacebookIcon, InstagramIcon } from "@/components/icons/social-icons";
import { WhatsAppIcon } from "@/components/icons/whatsapp-icon";
import { shopCategories } from "@/data/products";
import { telUrl, whatsappUrl } from "@/lib/contact";
import { SHOP } from "@/lib/site";
import { useShop } from "@/store/shop";

const heading = "text-[10px] font-bold uppercase tracking-[0.2em] text-espresso-foreground/45";
const link = "text-xs font-semibold text-espresso-foreground/80 transition-colors hover:text-sand";

export function Footer() {
  const { products } = useShop();
  const whatsapp = SHOP.whatsapp
    ? whatsappUrl(SHOP.whatsapp, `Bonjour ${SHOP.name}, j'aimerais avoir des informations.`)
    : null;
  const socials = [
    { label: "Facebook", href: SHOP.social.facebook, Icon: FacebookIcon },
    { label: "Instagram", href: SHOP.social.instagram, Icon: InstagramIcon },
    ...(whatsapp ? [{ label: "WhatsApp", href: whatsapp, Icon: WhatsAppIcon }] : []),
  ];

  return (
    <footer className="mt-24 bg-espresso text-espresso-foreground">
      <div className="section-shell pt-12 lg:pt-16">
        <div className="grid gap-6 rounded-[1.5rem] border border-espresso-foreground/10 bg-espresso-foreground/[0.04] p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-sand">
              Sur-mesure · devis gratuit
            </p>
            <h2 className="display-title mt-3 text-4xl sm:text-5xl">
              Un projet de meuble ? Parlons-en.
            </h2>
            <p className="mt-3 max-w-xl text-xs leading-6 text-espresso-foreground/60">
              Cuisine, dressing, chambre, porte ou meuble TV : envoyez-nous vos dimensions, nous
              vous répondons sous 24 h ouvrées.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="pill-button bg-[#25D366] text-white hover:bg-[#1ebe5a]"
              >
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
              </a>
            )}
            <Link
              to="/contact"
              className="pill-button bg-espresso-foreground text-espresso hover:bg-sand"
            >
              Demander un devis <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="section-shell grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.75fr_0.75fr_1.1fr] lg:py-16">
        <div>
          <Logo light size="lg" />
          <p className="mt-6 max-w-xs text-xs leading-6 text-espresso-foreground/60">
            Mobilier moderne et agencement sur mesure, fabriqués en Tunisie pour des intérieurs qui
            durent.
          </p>
          <div className="mt-6 flex gap-2.5">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${SHOP.name} sur ${label}`}
                title={label}
                className="grid h-10 w-10 place-items-center rounded-full border border-espresso-foreground/15 text-espresso-foreground/85 transition-colors hover:border-sand hover:bg-sand hover:text-espresso"
              >
                <Icon className="h-[17px] w-[17px]" />
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Boutique">
          <h3 className={heading}>Boutique</h3>
          <ul className="mt-5 space-y-3">
            <li>
              <Link to="/catalogue" search={{ category: undefined, q: undefined }} className={link}>
                Tout le catalogue
              </Link>
            </li>
            {shopCategories(products).map((category) => (
              <li key={category}>
                <Link to="/catalogue" search={{ category, q: undefined }} className={link}>
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={SHOP.name}>
          <h3 className={heading}>{SHOP.name}</h3>
          <ul className="mt-5 space-y-3">
            <li>
              <Link to="/a-propos" className={link}>
                Notre atelier
              </Link>
            </li>
            <li>
              <Link to="/collections" className={link}>
                Collections & réalisations
              </Link>
            </li>
            <li>
              <Link to="/contact" className={link}>
                Devis sur-mesure
              </Link>
            </li>
            <li>
              <Link to="/compte" search={{ mode: undefined }} className={link}>
                Mon compte
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h3 className={heading}>Contact</h3>
          <ul className="mt-5 space-y-4 text-xs text-espresso-foreground/80">
            <li>
              <a
                href={telUrl(SHOP.phone)}
                className="flex items-center gap-3 font-semibold hover:text-sand"
              >
                <Phone className="h-4 w-4 shrink-0 text-sand" />
                {SHOP.phoneDisplay}
              </a>
            </li>
            {whatsapp && (
              <li>
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 font-semibold hover:text-sand"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-sand" />
                  Écrire sur WhatsApp
                </a>
              </li>
            )}
            <li>
              <a
                href={`mailto:${SHOP.email}`}
                className="flex items-center gap-3 break-all font-semibold hover:text-sand"
              >
                <Mail className="h-4 w-4 shrink-0 text-sand" />
                {SHOP.email}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-sand" />
              {SHOP.area}
            </li>
            <li className="flex items-center gap-3">
              <Clock3 className="h-4 w-4 shrink-0 text-sand" />
              {SHOP.hours}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-espresso-foreground/10">
        <div className="section-shell flex flex-col gap-3 py-5 text-[10px] text-espresso-foreground/45 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {SHOP.name}. Tous droits réservés.
          </p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5" /> Paiement à la livraison
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Garantie 5 ans
            </span>
            <Link to="/admin" className="hover:text-sand">
              Espace administrateur
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
