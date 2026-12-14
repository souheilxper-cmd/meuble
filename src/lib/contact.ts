import { formatPrice, hasStandardSize, type Product } from "@/data/products";
import type { Order, OrderStatus, QuoteRequest } from "@/data/orders";
import { SHOP } from "@/lib/site";

export const digitsOf = (value: string) => value.replace(/\D/g, "");

/**
 * Normalise un numéro au format international sans « + » (ex. 21622418630).
 * Un numéro tunisien à 8 chiffres reçoit l'indicatif 216.
 */
export function toInternationalNumber(phone: string, defaultCountryCode = "216"): string | null {
  let digits = digitsOf(phone);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 8) digits = `${defaultCountryCode}${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export function whatsappUrl(phone: string, message: string): string | null {
  const number = toInternationalNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}

export function telUrl(phone: string): string {
  const number = toInternationalNumber(phone);
  return number ? `tel:+${number}` : `tel:${phone.replace(/[^\d+]/g, "")}`;
}

const cm = (value: number) =>
  new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 1 }).format(value);

/** « L 280 × H 295 × P 60 cm », en ignorant les valeurs absentes. */
export function formatCustomDimensions(dimensions: {
  widthCm: number | null;
  heightCm: number | null;
  depthCm: number | null;
}): string | null {
  const parts = [
    dimensions.widthCm != null ? `L ${cm(dimensions.widthCm)}` : null,
    dimensions.heightCm != null ? `H ${cm(dimensions.heightCm)}` : null,
    dimensions.depthCm != null ? `P ${cm(dimensions.depthCm)}` : null,
  ].filter(Boolean);
  return parts.length ? `${parts.join(" × ")} cm` : null;
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** Cœur du message : le prix n'est proposé que tant que le client n'a pas accepté le devis. */
function quoteStatusLines(quote: QuoteRequest): string[] {
  switch (quote.status) {
    case "Confirmé":
      return [
        "Votre projet est bien confirmé, merci pour votre confiance.",
        "Nous vous tiendrons au courant de l'avancement de la fabrication.",
      ];
    case "En fabrication":
      return [
        "Votre projet est en cours de fabrication dans notre atelier.",
        "Nous vous contacterons pour convenir de la date de livraison et d'installation.",
      ];
    case "Livré":
      return [
        "Votre projet a bien été livré, merci pour votre confiance.",
        "N'hésitez pas à nous écrire si vous avez la moindre question.",
      ];
    case "Annulé":
      return [
        "Votre demande a été annulée.",
        "N'hésitez pas à nous écrire si vous souhaitez la reprendre.",
      ];
    default:
      return quote.quotedPrice != null
        ? [
            `Notre devis s'élève à ${formatPrice(quote.quotedPrice)}, fabrication, livraison et installation comprises.`,
            "Souhaitez-vous que nous lancions la fabrication ?",
          ]
        : ["Pouvons-nous convenir d'un moment pour affiner les détails de votre projet ?"];
  }
}

/** Message WhatsApp pré-rempli pour écrire au client d'un devis, selon son avancement. */
export function quoteWhatsAppMessage(quote: QuoteRequest): string {
  const subject = quote.productTitle
    ? `${quote.productTitle} sur-mesure`
    : `votre projet${quote.productCategory ? ` (${quote.productCategory})` : ""}`;
  const dimensions = formatCustomDimensions(quote);
  const details = [dimensions, quote.material].filter(Boolean).join(", ");
  return [
    `Bonjour ${firstName(quote.customer.name)},`,
    "",
    `Ici l'atelier ${SHOP.name}, au sujet de votre demande ${quote.reference} pour ${subject}${details ? ` (${details})` : ""}.`,
    "",
    ...quoteStatusLines(quote),
    "",
    "Bien cordialement,",
    SHOP.name,
  ].join("\n");
}

/** Fin du message : plus de livraison à organiser une fois la commande livrée ou annulée. */
function orderStatusLines(status: OrderStatus): string[] {
  switch (status) {
    case "Confirmé":
      return [
        "Votre commande est bien confirmée, merci pour votre confiance.",
        "Nous vous contacterons pour convenir de la date de livraison et d'installation.",
      ];
    case "En fabrication":
      return [
        "Votre commande est en cours de fabrication dans notre atelier.",
        "Nous vous contacterons pour convenir de la date de livraison et d'installation.",
      ];
    case "Livré":
      return [
        "Votre commande a bien été livrée, merci pour votre confiance.",
        "N'hésitez pas à nous écrire si vous avez la moindre question.",
      ];
    case "Annulé":
      return [
        "Votre commande a été annulée.",
        "N'hésitez pas à nous écrire si vous souhaitez la reprendre.",
      ];
    default:
      return ["Nous vous contactons pour convenir de la date de livraison et d'installation."];
  }
}

/** Message WhatsApp pré-rempli pour écrire au client d'une commande, selon son avancement. */
export function orderWhatsAppMessage(order: Order): string {
  const items = order.items.map((item) => `• ${item.title} × ${item.quantity}`).join("\n");
  return [
    `Bonjour ${firstName(order.customer.name)},`,
    "",
    order.status === "En attente"
      ? `Merci pour votre commande ${order.reference} chez ${SHOP.name} :`
      : `Ici l'atelier ${SHOP.name}, au sujet de votre commande ${order.reference} :`,
    items,
    `Total : ${formatPrice(order.total)}`,
    "",
    ...orderStatusLines(order.status),
    "",
    "Bien cordialement,",
    SHOP.name,
  ].join("\n");
}

/** Message WhatsApp envoyé à la boutique depuis une fiche produit. */
export function productWhatsAppMessage(product: Product): string {
  const price = product.allowStandard ? ` à ${formatPrice(product.price)}` : "";
  return [
    `Bonjour ${SHOP.name}, je suis intéressé(e) par « ${product.title} »${price}.`,
    ...(hasStandardSize(product) ? [`Dimensions standard : ${product.dimensions}.`] : []),
    "Pouvez-vous me renseigner ?",
  ].join("\n");
}

/** Lien WhatsApp vers la boutique pour un produit, ou null si aucun numéro n'est configuré. */
export const shopWhatsAppForProduct = (product: Product) =>
  SHOP.whatsapp ? whatsappUrl(SHOP.whatsapp, productWhatsAppMessage(product)) : null;
