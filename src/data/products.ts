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
/** Photos des réalisations de l'atelier, servies depuis public/produits. */
const photo = (name: string) => `/produits/${name}.webp`;

export const CATEGORY_DETAILS: Record<
  Category,
  { image: string; subtitle: string; number: string }
> = {
  Cuisine: {
    image: photo("cuisine-01"),
    subtitle: "Cuisines & rangements",
    number: "01",
  },
  "Porte d'entrée": {
    image: photo("porte-entree-01"),
    subtitle: "Bois massif & sécurité",
    number: "02",
  },
  Chambre: {
    image: img("photo-1505693416388-ac5ce068fe85"),
    subtitle: "Lits & tables de nuit",
    number: "03",
  },
  Dressing: {
    image: photo("dressing-01"),
    subtitle: "Vestiaires sur mesure",
    number: "04",
  },
  "Table TV": {
    image: photo("table-tv-01"),
    subtitle: "Meubles TV & consoles",
    number: "05",
  },
};

type SeedProduct = Omit<Product, "allowStandard" | "allowCustom"> &
  Partial<Pick<Product, "allowStandard">>;

/** Réalisation de l'atelier (photo réelle) : fabriquée sur mesure, prix sur devis. */
const realisation = ({
  photo: name,
  ...product
}: Pick<Product, "id" | "title" | "category" | "materials" | "description" | "featured"> & {
  photo: string;
}): SeedProduct => ({
  ...product,
  image: photo(name),
  price: 0,
  dimensions: "Sur mesure",
  stock: "Sur commande",
  allowStandard: false,
});

/** Les réalisations réelles de l'atelier, une photo par produit. */
const REALISATIONS: SeedProduct[] = [
  realisation({
    id: "cuisine-noir-bois",
    title: "Cuisine Noir & Bois",
    category: "Cuisine",
    photo: "cuisine-01",
    materials: ["MDF laqué", "Effet bois"],
    description:
      "Cuisine en L avec îlot : colonnes noires brillantes, façades effet bois et éclairage LED intégré. Conçue et posée sur mesure par notre atelier.",
    featured: true,
  }),
  realisation({
    id: "cuisine-colonnes",
    title: "Cuisine Colonnes",
    category: "Cuisine",
    photo: "cuisine-02",
    materials: ["MDF laqué", "Effet bois"],
    description:
      "Colonnes four et réfrigérateur encastrées, niche effet bois éclairée par LED et plan de travail sombre. Chaque cuisine est dessinée selon votre pièce.",
    featured: true,
  }),
  realisation({
    id: "porte-double-prestige",
    title: "Double porte Prestige",
    category: "Porte d'entrée",
    photo: "porte-entree-01",
    materials: ["Bois massif"],
    description:
      "Double porte d'entrée en bois verni, à l'encadrement large et profond. Fabriquée aux dimensions de votre ouverture et posée par notre équipe.",
    featured: true,
  }),
  realisation({
    id: "porte-double-lames",
    title: "Double porte à lames",
    category: "Porte d'entrée",
    photo: "porte-entree-02",
    materials: ["Bois massif"],
    description:
      "Double porte asymétrique à lames horizontales, longue poignée dorée et large habillage en bois : un modèle sobre et chaleureux.",
    featured: false,
  }),
  realisation({
    id: "porte-filets",
    title: "Porte Filets",
    category: "Porte d'entrée",
    photo: "porte-entree-03",
    materials: ["Bois massif"],
    description:
      "Porte pleine en bois verni, rehaussée de fins filets clairs et d'un chambranle mouluré.",
    featured: false,
  }),
  realisation({
    id: "porte-arc",
    title: "Porte sculptée Arc",
    category: "Porte d'entrée",
    photo: "porte-entree-04",
    materials: ["Bois massif"],
    description: "Porte à panneaux moulurés et décor sculpté en arcs, finition bois verni.",
    featured: false,
  }),
  realisation({
    id: "porte-double-arc",
    title: "Double porte Arc",
    category: "Porte d'entrée",
    photo: "porte-entree-05",
    materials: ["Bois massif"],
    description:
      "Le décor sculpté en arcs en version deux vantaux, pour les entrées larges. Panneaux moulurés et finition vernie.",
    featured: true,
  }),
  realisation({
    id: "porte-double-voile",
    title: "Double porte Voile",
    category: "Porte d'entrée",
    photo: "porte-entree-06",
    materials: ["Bois massif"],
    description:
      "Double porte au motif de voiles, jeu de bois clair et foncé et poignée inox cintrée.",
    featured: true,
  }),
  realisation({
    id: "porte-rainuree",
    title: "Porte rainurée",
    category: "Porte d'entrée",
    photo: "porte-entree-07",
    materials: ["Bois"],
    description:
      "Porte pleine teinte foncée à rainures horizontales, photographiée dans notre atelier avant la pose.",
    featured: false,
  }),
  realisation({
    id: "porte-coulissante",
    title: "Porte coulissante",
    category: "Porte d'entrée",
    photo: "porte-entree-08",
    materials: ["Bois"],
    description:
      "Porte coulissante en applique avec coffre de rail en bois et décor courbe : la solution quand la place manque pour un battant.",
    featured: false,
  }),
  realisation({
    id: "encadrement-passage",
    title: "Encadrement de passage",
    category: "Porte d'entrée",
    photo: "porte-entree-09",
    materials: ["Bois"],
    description:
      "Habillage bois pour une grande ouverture entre deux pièces : chambranle large et finition vernie, réalisé à vos mesures.",
    featured: false,
  }),
  realisation({
    id: "armoire-six-portes",
    title: "Armoire 6 portes",
    category: "Dressing",
    photo: "dressing-01",
    materials: ["Effet bois"],
    description:
      "Armoire du sol au plafond : six portes battantes effet bois et poignées verticales noires. Intérieur (penderies, étagères, tiroirs) aménagé selon vos besoins.",
    featured: true,
  }),
  realisation({
    id: "mur-tv-marbre-led",
    title: "Mur TV Marbre LED",
    category: "Table TV",
    photo: "table-tv-01",
    materials: ["MDF laqué", "Effet marbre"],
    description:
      "Panneau TV effet marbre gris rétroéclairé par LED, meuble bas suspendu et vitrine verticale éclairée.",
    featured: true,
  }),
  realisation({
    id: "mur-tv-bois-marbre",
    title: "Mur TV Bois & Marbre",
    category: "Table TV",
    photo: "table-tv-02",
    materials: ["Effet bois", "Effet marbre"],
    description:
      "Mur habillé effet bois à tasseaux, cadre TV effet marbre blanc et console basse suspendue.",
    featured: true,
  }),
];

/**
 * Catalogue de départ : les réalisations de l'atelier, dans l'ordre des catégories.
 * Utilisé hors connexion Supabase et pour db/seed.sql.
 */
export const INITIAL_PRODUCTS: Product[] = CATEGORIES.flatMap((category) =>
  REALISATIONS.filter((product) => product.category === category),
).map((product) => ({
  ...product,
  allowStandard: product.allowStandard ?? true,
  allowCustom: true,
}));

/** Catégories montrées dans la boutique : celles qui ont des produits (toutes tant que le catalogue charge). */
export const shopCategories = (products: Pick<Product, "category">[]): Category[] => {
  const used = CATEGORIES.filter((category) =>
    products.some((product) => product.category === category),
  );
  return used.length ? used : [...CATEGORIES];
};

export const formatPrice = (price: number) =>
  `${new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 0 }).format(price)} DT`;

/** Prix de départ indicatif d'un produit sur devis (« dès … »), ou null quand il n'y en a pas. */
export const startingPrice = (product: Pick<Product, "price">) =>
  product.price > 0 ? `dès ${formatPrice(product.price)}` : null;

/** Prix affiché : prix fixe en vente standard, sinon « Sur devis » (avec le prix de départ s'il existe). */
export const priceLabel = (product: Pick<Product, "price" | "allowStandard">) =>
  product.allowStandard
    ? formatPrice(product.price)
    : ["Sur devis", startingPrice(product)].filter(Boolean).join(" · ");

export const findProduct = (id: string, products: Product[]) =>
  products.find((product) => product.id === id);
