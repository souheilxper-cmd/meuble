export const CATEGORIES = ["Cuisine", "Porte d'entrée", "Chambre", "Dressing", "Table TV"] as const;

export type Category = (typeof CATEGORIES)[number];
export const STOCK_STATUSES = ["En stock", "Sur commande", "Rupture"] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export type Product = {
  id: string;
  title: string;
  category: Category;
  price: number;
  dimensions: string;
  materials: string[];
  image: string;
  description: string;
  stock: StockStatus;
  featured: boolean;
  badge?: string;
  /** Vente directe en taille standard (prix fixe, ajout au panier). */
  allowStandard: boolean;
  /** Demande de devis sur-mesure (dimensions, finition). */
  allowCustom: boolean;
};

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=88`;

export const CATEGORY_DETAILS: Record<
  Category,
  { image: string; subtitle: string; number: string }
> = {
  Cuisine: {
    image: img("photo-1556912172-45b7abe8b7e1"),
    subtitle: "Cuisines & rangements",
    number: "01",
  },
  "Porte d'entrée": {
    image: img("photo-1538766017398-415434a31a5b"),
    subtitle: "Bois massif & sécurité",
    number: "02",
  },
  Chambre: {
    image: img("photo-1505693416388-ac5ce068fe85"),
    subtitle: "Lits & tables de nuit",
    number: "03",
  },
  Dressing: {
    image: img("photo-1595428774223-ef52624120d2"),
    subtitle: "Vestiaires sur mesure",
    number: "04",
  },
  "Table TV": {
    image: img("photo-1594026112284-02bb6f3352fe"),
    subtitle: "Meubles TV & consoles",
    number: "05",
  },
};

type SeedProduct = Omit<Product, "allowStandard" | "allowCustom">;

const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: "cuisine-neroli",
    title: "Cuisine Néroli",
    category: "Cuisine",
    price: 12800,
    dimensions: "L 320 × P 65 × H 240 cm",
    materials: ["MDF laqué", "Chêne", "Quartz"],
    image: img("photo-1556912172-45b7abe8b7e1"),
    description:
      "Une cuisine linéaire aux façades mates, réchauffée par des niches en chêne naturel et un plan de travail en quartz.",
    stock: "Sur commande",
    featured: true,
    badge: "Signature",
  },
  {
    id: "cuisine-terra",
    title: "Cuisine Terra",
    category: "Cuisine",
    price: 16400,
    dimensions: "L 380 × P 70 × H 250 cm",
    materials: ["Bois massif", "MDF laqué", "Céramique"],
    image: img("photo-1600489000022-c2086d79f9d4"),
    description:
      "Un îlot généreux et des lignes architecturales pour une cuisine pensée comme une véritable pièce à vivre.",
    stock: "Sur commande",
    featured: false,
    badge: "Nouveau",
  },
  {
    id: "cuisine-ligne",
    title: "Cuisine Ligne 04",
    category: "Cuisine",
    price: 8900,
    dimensions: "L 280 × P 60 × H 220 cm",
    materials: ["MDF laqué", "Noyer", "Compact"],
    image: img("photo-1600566752229-250ed79470f8"),
    description:
      "Des façades sans poignées, un éclairage intégré et des rangements optimisés pour les espaces urbains.",
    stock: "En stock",
    featured: true,
  },
  {
    id: "porte-atlas",
    title: "Porte Atlas",
    category: "Porte d'entrée",
    price: 3900,
    dimensions: "L 110 × H 240 cm",
    materials: ["Bois massif", "Acier", "Verre"],
    image: img("photo-1538766017398-415434a31a5b"),
    description:
      "Une porte d'entrée monolithique en bois massif, sécurisée par une serrure multipoints et des inserts métalliques.",
    stock: "Sur commande",
    featured: true,
    badge: "Sur mesure",
  },
  {
    id: "porte-sienna",
    title: "Porte Sienna",
    category: "Porte d'entrée",
    price: 4650,
    dimensions: "L 120 × H 260 cm",
    materials: ["Noyer", "Aluminium", "Verre"],
    image: img("photo-1558997519-83ea9252edf8"),
    description:
      "Le noyer vertical rencontre un vitrage sablé pour une entrée lumineuse, confidentielle et parfaitement isolée.",
    stock: "Sur commande",
    featured: false,
  },
  {
    id: "porte-origine",
    title: "Porte Origine",
    category: "Porte d'entrée",
    price: 2950,
    dimensions: "L 100 × H 215 cm",
    materials: ["Chêne", "Acier"],
    image: img("photo-1605146769289-440113cc3d00"),
    description:
      "Un design essentiel aux veines apparentes, avec finition huilée et quincaillerie noire minimaliste.",
    stock: "En stock",
    featured: false,
  },
  {
    id: "chambre-alba",
    title: "Chambre Alba",
    category: "Chambre",
    price: 5200,
    dimensions: "Lit 180 × 200 cm · 2 chevets",
    materials: ["Chêne", "Lin", "MDF laqué"],
    image: img("photo-1505693416388-ac5ce068fe85"),
    description:
      "Une tête de lit enveloppante en chêne et lin, accompagnée de deux chevets suspendus aux tiroirs silencieux.",
    stock: "En stock",
    featured: true,
    badge: "Best-seller",
  },
  {
    id: "chambre-noa",
    title: "Lit Noa",
    category: "Chambre",
    price: 3490,
    dimensions: "L 190 × P 220 × H 110 cm",
    materials: ["Noyer", "Bouclé", "MDF laqué"],
    image: img("photo-1616594039964-ae9021a400a0"),
    description:
      "Des angles adoucis et une tête de lit textile pour créer une chambre calme, tactile et intemporelle.",
    stock: "Sur commande",
    featured: false,
  },
  {
    id: "chambre-silo",
    title: "Chevets Silo",
    category: "Chambre",
    price: 1180,
    dimensions: "L 50 × P 40 × H 48 cm · la paire",
    materials: ["Bois massif", "Chêne"],
    image: img("photo-1532372320572-cda25653a26d"),
    description:
      "Deux chevets sculptés dans la masse, avec tiroir invisible et finition naturelle mate.",
    stock: "En stock",
    featured: false,
  },
  {
    id: "dressing-serein",
    title: "Dressing Serein",
    category: "Dressing",
    price: 7400,
    dimensions: "L 360 × P 60 × H 270 cm",
    materials: ["MDF laqué", "Chêne", "Verre"],
    image: img("photo-1595428774223-ef52624120d2"),
    description:
      "Un vestiaire ouvert rythmé par le chêne, avec penderies, tiroirs et éclairage LED à intensité variable.",
    stock: "Sur commande",
    featured: true,
    badge: "Sur mesure",
  },
  {
    id: "dressing-arc",
    title: "Dressing Arc",
    category: "Dressing",
    price: 9800,
    dimensions: "L 420 × P 65 × H 280 cm",
    materials: ["Noyer", "Aluminium", "Verre"],
    image: img("photo-1558997519-83ea9252edf8"),
    description:
      "Des portes vitrées profilées et des modules intérieurs ajustables pour exposer et protéger votre garde-robe.",
    stock: "Sur commande",
    featured: false,
  },
  {
    id: "dressing-module",
    title: "Dressing Module 02",
    category: "Dressing",
    price: 4650,
    dimensions: "L 240 × P 58 × H 240 cm",
    materials: ["MDF laqué", "Mélaminé"],
    image: img("photo-1595428774223-ef52624120d2"),
    description:
      "Une composition compacte et évolutive qui exploite chaque centimètre sans alourdir la chambre.",
    stock: "En stock",
    featured: false,
  },
  {
    id: "tv-onde",
    title: "Meuble TV Onde",
    category: "Table TV",
    price: 2390,
    dimensions: "L 240 × P 45 × H 52 cm",
    materials: ["Noyer", "MDF laqué"],
    image: img("photo-1594026112284-02bb6f3352fe"),
    description:
      "Un meuble bas en noyer, animé par des façades rainurées et un passage de câbles totalement dissimulé.",
    stock: "En stock",
    featured: true,
    badge: "Nouveau",
  },
  {
    id: "tv-strate",
    title: "Console Strate",
    category: "Table TV",
    price: 1790,
    dimensions: "L 200 x P 42 x H 55 cm",
    materials: ["Chêne", "Acier"],
    image: img("photo-1598928506311-c55ded91a20c"),
    description:
      "Un volume flottant aux lignes pures, avec trois rangements et une finition chêne brossé.",
    stock: "En stock",
    featured: false,
  },
  {
    id: "tv-mono",
    title: "Meuble TV Mono",
    category: "Table TV",
    price: 3150,
    dimensions: "L 300 × P 48 × H 58 cm",
    materials: ["MDF laqué", "Pierre", "Noyer"],
    image: img("photo-1586023492125-27b2c045efd7"),
    description:
      "Une console spectaculaire habillée de pierre et de noyer, dessinée pour les grands espaces de réception.",
    stock: "Sur commande",
    featured: true,
  },
];

/** Catalogue de départ : utilisé hors connexion Supabase et pour db/seed.sql. */
export const INITIAL_PRODUCTS: Product[] = SEED_PRODUCTS.map((product) => ({
  ...product,
  allowStandard: true,
  allowCustom: true,
}));

export const ALL_MATERIALS = [
  "Bois massif",
  "MDF laqué",
  "Chêne",
  "Noyer",
  "Quartz",
  "Verre",
  "Acier",
  "Aluminium",
  "Pierre",
];

export const formatPrice = (price: number) =>
  `${new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 0 }).format(price)} DT`;

export const findProduct = (id: string, products: Product[]) =>
  products.find((product) => product.id === id);
