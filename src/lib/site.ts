/**
 * Coordonnées de la boutique, affichées sur tout le site (en-tête, pied de page,
 * contact, fiches produits) et utilisées pour les liens d'appel / WhatsApp.
 */
export const SHOP = {
  name: "BS Meuble",
  tagline: "Mobilier moderne",
  phoneDisplay: "+216 98 196 619",
  phone: "+21698196619",
  /** Numéro WhatsApp de la boutique (ex. "+216 20 000 000"). Vide = boutons masqués. */
  whatsapp: "+216 98 196 619",
  email: "souheilxper@gmail.com",
  /** Zone desservie (affichée à la place d'une adresse d'atelier). */
  area: "Livraison & installation partout en Tunisie",
  hours: "Lun–Sam · 9 h à 18 h",
  social: {
    facebook: "https://www.facebook.com/people/BS-meuble/61571077907251/",
    instagram: "https://www.instagram.com/bs.meuble/",
    instagramHandle: "@bs.meuble",
  },
  logo: { dark: "/brand/logo.webp", light: "/brand/logo-light.webp", width: 480, height: 271 },
} as const;
