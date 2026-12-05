/** Commandes (taille standard) et demandes de devis (sur-mesure). */

export type Customer = {
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  address: string | null;
};

export const ORDER_STATUSES = [
  "En attente",
  "Confirmé",
  "En fabrication",
  "Livré",
  "Annulé",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderItem = { productId: string; title: string; quantity: number; price: number };

export type Order = {
  id: string;
  reference: string;
  customer: Customer;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  notes: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt?: string;
  /** Date de passage à « Livré » (null tant que la commande n'est pas livrée). */
  deliveredAt?: string | null;
  /** Compte client qui a passé la commande (absent ou null = sans compte). */
  accountId?: string | null;
};

export const QUOTE_STATUSES = [
  "En attente",
  "Devis envoyé",
  "Confirmé",
  "En fabrication",
  "Livré",
  "Annulé",
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export type QuoteSource = "produit" | "contact";

export type QuoteRequest = {
  id: string;
  reference: string;
  source: QuoteSource;
  productId: string | null;
  productTitle: string | null;
  productCategory: string | null;
  widthCm: number | null;
  heightCm: number | null;
  depthCm: number | null;
  material: string | null;
  budget: string | null;
  notes: string;
  customer: Customer;
  quotedPrice: number | null;
  adminNotes: string | null;
  status: QuoteStatus;
  createdAt: string;
  updatedAt: string;
  /** Date de passage à « Livré » (null tant que le projet n'est pas livré). */
  deliveredAt?: string | null;
  /** Compte client qui a envoyé la demande (absent ou null = sans compte). */
  accountId?: string | null;
};

/** Données saisies par le client au moment de commander. */
export type CheckoutInput = { customer: Customer; notes: string | null };

/** Données saisies par le client pour une demande de devis. */
export type QuoteInput = {
  source: QuoteSource;
  productId: string | null;
  productCategory: string | null;
  widthCm: number | null;
  heightCm: number | null;
  depthCm: number | null;
  material: string | null;
  budget: string | null;
  notes: string;
  customer: Customer;
};

export type OrderPatch = { status?: OrderStatus; adminNotes?: string | null };
export type QuotePatch = {
  status?: QuoteStatus;
  quotedPrice?: number | null;
  adminNotes?: string | null;
};

/** Bois et finitions proposés dans le formulaire sur-mesure. */
export const WOOD_FINISHES = [
  "Chêne massif",
  "Noyer",
  "Hêtre",
  "Frêne",
  "Placage chêne",
  "MDF laqué",
  "Mélaminé",
  "Conseil de l'atelier",
] as const;

export const QUOTE_BUDGETS = [
  "À définir ensemble",
  "Moins de 3 000 DT",
  "3 000 – 8 000 DT",
  "8 000 – 15 000 DT",
  "Plus de 15 000 DT",
] as const;

const customer = (
  name: string,
  phone: string,
  city: string,
  extra: Partial<Customer> = {},
): Customer => ({ name, phone, email: null, city, address: null, ...extra });

/** Données de démonstration (mode sans Supabase uniquement). */
// Toutes les pièces du catalogue sont sur devis : les ventes de démonstration sont des devis.
export const DEMO_ORDERS: Order[] = [];

export const DEMO_QUOTES: QuoteRequest[] = [
  {
    id: "demo-quote-1003",
    reference: "DEV-2026-01003",
    source: "produit",
    productId: "armoire-six-portes",
    productTitle: "Armoire 6 portes",
    productCategory: "Dressing",
    widthCm: 420,
    heightCm: 295,
    depthCm: 65,
    material: "Noyer",
    budget: null,
    notes: "Adapter la hauteur sous plafond et prévoir une teinte noyer clair.",
    customer: customer("Syrine Gharbi", "+216 55 714 820", "Gammarth", {
      email: "syrine@example.tn",
    }),
    quotedPrice: null,
    adminNotes: null,
    status: "En attente",
    createdAt: "2026-12-02T08:45:00.000Z",
    updatedAt: "2026-12-02T08:45:00.000Z",
  },
  {
    id: "demo-quote-1002",
    reference: "DEV-2026-01002",
    source: "produit",
    productId: "cuisine-noir-bois",
    productTitle: "Cuisine Noir & Bois",
    productCategory: "Cuisine",
    widthCm: 340,
    heightCm: 240,
    depthCm: 62,
    material: "Chêne massif",
    budget: null,
    notes: "Cuisine en L avec îlot, plan de travail clair.",
    customer: customer("Karim Jaziri", "+216 20 334 991", "Sfax"),
    quotedPrice: 14900,
    adminNotes: "Devis envoyé par WhatsApp le 30/11.",
    status: "Devis envoyé",
    createdAt: "2026-11-27T17:10:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
  },
  {
    id: "demo-quote-1001",
    reference: "DEV-2026-01001",
    source: "contact",
    productId: null,
    productTitle: null,
    productCategory: "Projet complet / autre",
    widthCm: null,
    heightCm: null,
    depthCm: null,
    material: null,
    budget: "8 000 – 15 000 DT",
    notes: "Agencement complet d'un appartement neuf : cuisine, dressing et porte d'entrée.",
    customer: customer("Amira Dridi", "+216 97 120 455", "Tunis", { email: "amira@example.tn" }),
    quotedPrice: null,
    adminNotes: null,
    status: "En attente",
    createdAt: "2026-11-20T12:00:00.000Z",
    updatedAt: "2026-11-20T12:00:00.000Z",
  },
  {
    id: "demo-quote-1000",
    reference: "DEV-2026-01000",
    source: "produit",
    productId: "mur-tv-marbre-led",
    productTitle: "Mur TV Marbre LED",
    productCategory: "Table TV",
    widthCm: 320,
    heightCm: 260,
    depthCm: 45,
    material: "Effet marbre",
    budget: null,
    notes: "Même modèle, marbre plus clair et vitrine à gauche.",
    customer: customer("Ines Ben Salah", "+216 22 418 630", "La Marsa", {
      email: "ines@example.tn",
      address: "12 rue des Jasmins",
    }),
    quotedPrice: 3600,
    adminNotes: "Acompte reçu, pose prévue mi-décembre.",
    status: "En fabrication",
    createdAt: "2026-11-12T10:12:00.000Z",
    updatedAt: "2026-11-18T09:00:00.000Z",
  },
  {
    id: "demo-quote-999",
    reference: "DEV-2026-00999",
    source: "produit",
    productId: "porte-double-voile",
    productTitle: "Double porte Voile",
    productCategory: "Porte d'entrée",
    widthCm: 160,
    heightCm: 240,
    depthCm: null,
    material: "Bois massif",
    budget: null,
    notes: "Porte d'entrée de villa, teinte un peu plus foncée.",
    customer: customer("Nadia Khelifi", "+216 24 803 419", "Nabeul", {
      address: "Avenue Habib Thameur",
    }),
    quotedPrice: 4200,
    adminNotes: "Posée le 20/11.",
    status: "Livré",
    createdAt: "2026-10-28T11:30:00.000Z",
    updatedAt: "2026-11-20T15:00:00.000Z",
    deliveredAt: "2026-11-20T15:00:00.000Z",
  },
  {
    id: "demo-quote-998",
    reference: "DEV-2026-00998",
    source: "produit",
    productId: "armoire-six-portes",
    productTitle: "Armoire 6 portes",
    productCategory: "Dressing",
    widthCm: 300,
    heightCm: 270,
    depthCm: 60,
    material: "Effet bois",
    budget: null,
    notes: "Chambre parentale, du sol au plafond.",
    customer: customer("Walid Mansour", "+216 52 210 678", "Sousse", {
      address: "Route de la Corniche",
    }),
    quotedPrice: 3900,
    adminNotes: "Livrée et montée.",
    status: "Livré",
    createdAt: "2026-09-16T14:20:00.000Z",
    updatedAt: "2026-10-14T11:00:00.000Z",
    deliveredAt: "2026-10-14T11:00:00.000Z",
  },
];

/**
 * Applique une modification d'admin en tenant la date de livraison à jour,
 * comme le fait la base (trigger set_delivered_at) : posée au passage à
 * « Livré », effacée si la commande ou le devis en ressort.
 */
export function withStatusPatch<T extends { status: string; deliveredAt?: string | null }>(
  item: T,
  patch: Partial<T>,
  now = new Date().toISOString(),
): T {
  const next: T = { ...item, ...patch };
  if (patch.status === undefined || patch.status === item.status) return next;
  return { ...next, deliveredAt: patch.status === "Livré" ? now : null };
}
