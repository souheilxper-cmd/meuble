export const CATEGORIES = [
  "Cuisine",
  "Porte d'entrée",
  "Chambre",
  "Dressing",
  "Table TV",
  "Bureau",
  "Habillage mural",
] as const;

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
  /** Photo principale (cartes, panier, accueil). */
  image: string;
  /** Autres photos du même produit (autres angles, même pièce), après la principale. */
  gallery: string[];
  description: string;
  stock: StockStatus;
  featured: boolean;
  badge?: string;
  /** Vente directe en taille standard (prix fixe, ajout au panier). */
  allowStandard: boolean;
  /** Demande de devis sur-mesure (dimensions, finition). */
  allowCustom: boolean;
};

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
    image: photo("chambre-01"),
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
  Bureau: {
    image: photo("bureau-01"),
    subtitle: "Bureaux & salles de réunion",
    number: "06",
  },
  "Habillage mural": {
    image: photo("habillage-mural-01"),
    subtitle: "Panneaux & colonnes bois",
    number: "07",
  },
};

/** Toutes les photos d'un produit : la principale puis la galerie, sans doublon ni vide. */
export const productPhotos = (product: Pick<Product, "image"> & { gallery?: string[] }) =>
  [product.image, ...(product.gallery ?? [])].filter(
    (url, index, all) => url.trim() !== "" && all.indexOf(url) === index,
  );

type SeedProduct = Omit<Product, "allowStandard" | "allowCustom"> &
  Partial<Pick<Product, "allowStandard">>;

/**
 * Réalisation de l'atelier (photo réelle) : fabriquée sur mesure, prix sur devis.
 * photo : la photo principale ; photos : les autres vues du même produit.
 */
const realisation = ({
  photo: name,
  photos = [],
  ...product
}: Pick<Product, "id" | "title" | "category" | "materials" | "description" | "featured"> & {
  photo: string;
  photos?: string[];
}): SeedProduct => ({
  ...product,
  image: photo(name),
  gallery: photos.map(photo),
  price: 0,
  dimensions: "Sur mesure",
  stock: "Sur commande",
  allowStandard: false,
});

/** Les réalisations réelles de l'atelier (une ou plusieurs photos par produit). */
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
  realisation({
    id: "cuisine-blanc-noir-vitree",
    title: "Cuisine Blanc & Noir vitrée",
    category: "Cuisine",
    photo: "cuisine-03",
    photos: ["cuisine-04", "cuisine-05"],
    materials: ["MDF laqué", "Verre"],
    description:
      "Cuisine en L blanc brillant et plan de travail noir : vitrines hautes à cadre noir éclairées par LED, hotte inclinée, colonnes four, lave-linge et réfrigérateur. La même pièce accueille une niche TV effet marbre.",
    featured: true,
  }),
  realisation({
    id: "cuisine-blanche-colonnes",
    title: "Cuisine Blanche Colonnes",
    category: "Cuisine",
    photo: "cuisine-06",
    materials: ["MDF laqué", "Effet bois"],
    description:
      "Cuisine blanc brillant toute hauteur : colonnes qui intègrent four, lave-linge et réfrigérateur, étagère ouverte effet bois et longues poignées noires.",
    featured: false,
  }),
  realisation({
    id: "porte-acajou",
    title: "Porte Acajou",
    category: "Porte d'entrée",
    photo: "porte-entree-10",
    materials: ["Bois"],
    description:
      "Porte d'entrée en bois teinte acajou à rainures horizontales, poignée inox, posée dans un grand encadrement bois du sol au plafond.",
    featured: false,
  }),
  realisation({
    id: "lit-velours-dore",
    title: "Lit Velours Doré",
    category: "Chambre",
    photo: "chambre-01",
    photos: ["chambre-02"],
    materials: ["Velours", "Laqué blanc", "Finitions dorées"],
    description:
      "Tête de lit en velours à côtes verticales dans un cadre doré, sommier tapissier assorti et chevets blancs cannelés à filet doré.",
    featured: true,
  }),
  realisation({
    id: "chambre-capitonnee",
    title: "Chambre Capitonnée",
    category: "Chambre",
    photo: "chambre-03",
    photos: ["chambre-04"],
    materials: ["Tissu capitonné", "Laqué blanc"],
    description:
      "Lit à tête de lit capitonnée, banquette capitonnée en bout de lit, chevets et commode blancs aux pieds galbés, avec son miroir.",
    featured: true,
  }),
  realisation({
    id: "chambre-bois-massif",
    title: "Chambre Bois massif",
    category: "Chambre",
    photo: "chambre-05",
    photos: ["chambre-06"],
    materials: ["Bois massif"],
    description:
      "Lit en bois aux pieds tournés et chevets deux tiroirs à décor sculpté, dans une finition bois naturel chaleureuse.",
    featured: false,
  }),
  realisation({
    id: "lit-bois-tissu",
    title: "Lit Bois & Tissu",
    category: "Chambre",
    photo: "chambre-07",
    photos: ["chambre-08"],
    materials: ["Effet bois", "Tissu"],
    description:
      "Tête de lit tissu encadrée de panneaux bois, chevets intégrés et console murale suspendue avec son miroir.",
    featured: false,
  }),
  realisation({
    id: "chambre-panneaux-noirs",
    title: "Chambre Panneaux Noirs",
    category: "Chambre",
    photo: "chambre-09",
    materials: ["Tissu", "Effet bois"],
    description:
      "Mur de tête de lit en panneaux rembourrés noirs encadrés de bois, lit plateforme et chevets bois, sous un faux plafond éclairé.",
    featured: false,
  }),
  realisation({
    id: "lit-plateforme-noyer",
    title: "Lit Plateforme Noyer",
    category: "Chambre",
    photo: "chambre-10",
    materials: ["Effet noyer", "Tissu"],
    description:
      "Large tête de lit tissu à côtes verticales sur une plateforme effet noyer qui prolonge les chevets de chaque côté.",
    featured: false,
  }),
  realisation({
    id: "lit-coffre-tissu",
    title: "Lit Coffre Tissu",
    category: "Chambre",
    photo: "chambre-11",
    materials: ["Tissu", "Effet bois"],
    description:
      "Lit entièrement habillé de tissu gris clair, tête de lit à côtes verticales et chevets bois.",
    featured: false,
  }),
  realisation({
    id: "lit-capitonne-taupe",
    title: "Lit Capitonné Taupe",
    category: "Chambre",
    photo: "chambre-12",
    materials: ["Tissu capitonné", "Bois"],
    description:
      "Tête de lit capitonnée taupe, sommier crème et chevets bois clair à niche ouverte.",
    featured: false,
  }),
  realisation({
    id: "lit-capitonne-cadre-blanc",
    title: "Lit Capitonné Cadre Blanc",
    category: "Chambre",
    photo: "chambre-13",
    materials: ["Tissu capitonné", "Laqué blanc"],
    description:
      "Tête de lit capitonnée dans un cadre blanc, lit à cadre blanc et chevets deux tiroirs assortis.",
    featured: false,
  }),
  realisation({
    id: "lit-capitonne-beige",
    title: "Lit Capitonné Beige",
    category: "Chambre",
    photo: "chambre-14",
    materials: ["Tissu capitonné"],
    description:
      "Haute tête de lit capitonnée beige et chevets blancs trois tiroirs sur pieds bois.",
    featured: false,
  }),
  realisation({
    id: "coiffeuse-blanche-doree",
    title: "Coiffeuse Blanche & Dorée",
    category: "Chambre",
    photo: "chambre-15",
    materials: ["Laqué blanc", "Finitions dorées"],
    description:
      "Coiffeuse blanche à tiroirs et filets dorés, miroir rond cerclé d'or et pouf assorti.",
    featured: false,
  }),
  realisation({
    id: "coiffeuse-bois-etageres",
    title: "Coiffeuse Bois & Étagères",
    category: "Chambre",
    photo: "chambre-16",
    materials: ["Effet bois", "Verre"],
    description:
      "Coiffeuse-bureau effet bois avec caisson à tiroirs, colonne d'étagères en verre et miroir rond.",
    featured: false,
  }),
  realisation({
    id: "armoire-coulissante-miroir",
    title: "Armoire coulissante Miroir",
    category: "Dressing",
    photo: "dressing-02",
    photos: ["dressing-03"],
    materials: ["Effet bois", "Miroir"],
    description:
      "Armoire à portes coulissantes avec miroir central, du sol au plafond. Deux réalisations : finition chêne clair, et bois grisé avec colonne à portes battantes.",
    featured: true,
  }),
  realisation({
    id: "armoire-miroir-dore",
    title: "Armoire Miroir Doré",
    category: "Dressing",
    photo: "dressing-04",
    materials: ["Laqué blanc", "Miroir"],
    description: "Armoire blanche à portes coulissantes, dont une porte miroir au cadre doré.",
    featured: false,
  }),
  realisation({
    id: "armoire-chene-niche",
    title: "Armoire Chêne & Niche",
    category: "Dressing",
    photo: "dressing-05",
    materials: ["Effet chêne"],
    description:
      "Armoire effet chêne du sol au plafond, quatre portes à longues poignées et niche d'étagères ouverte au centre.",
    featured: false,
  }),
  realisation({
    id: "dressing-bois-gris",
    title: "Dressing Bois Gris",
    category: "Dressing",
    photo: "dressing-06",
    materials: ["Effet bois"],
    description:
      "Mur de rangement aux façades bois grisé veinées, sans poignées apparentes, sous un plafond éclairé.",
    featured: false,
  }),
  realisation({
    id: "armoire-blanc-laque",
    title: "Armoire Blanc Laqué",
    category: "Dressing",
    photo: "dressing-07",
    materials: ["Laqué blanc"],
    description:
      "Armoire encastrée blanc brillant, quatre portes rythmées par de fins profilés noirs.",
    featured: false,
  }),
  realisation({
    id: "placard-coulissant-integre",
    title: "Placard coulissant intégré",
    category: "Dressing",
    photo: "dressing-08",
    materials: ["Laqué", "Aluminium"],
    description:
      "Placard encastré à trois portes coulissantes crème et profilés aluminium, intégré dans l'épaisseur du mur.",
    featured: false,
  }),
  realisation({
    id: "dressing-laque-grege",
    title: "Dressing Laqué Grège",
    category: "Dressing",
    photo: "dressing-09",
    materials: ["MDF laqué"],
    description:
      "Dressing toute hauteur en laqué grège brillant, portes battantes et poignées noires.",
    featured: false,
  }),
  realisation({
    id: "mur-tv-tasseaux",
    title: "Mur TV Tasseaux",
    category: "Table TV",
    photo: "table-tv-03",
    materials: ["Effet bois", "Laqué blanc"],
    description:
      "Mur TV à tasseaux bois éclairés, panneau TV clair, meuble bas blanc suspendu et bibliothèque d'angle ouverte.",
    featured: true,
  }),
  realisation({
    id: "meuble-tv-cadre-bois",
    title: "Meuble TV Cadre Bois",
    category: "Table TV",
    photo: "table-tv-04",
    materials: ["Effet bois"],
    description:
      "Meuble TV bas effet bois encadré de deux colonnes d'étagères, avec éclairage LED autour de l'écran.",
    featured: false,
  }),
  realisation({
    id: "bureau-direction-noir",
    title: "Bureau de direction Noir",
    category: "Bureau",
    photo: "bureau-01",
    materials: ["Effet bois"],
    description:
      "Bureau de direction bois foncé à plateau blanc en porte-à-faux, devant un mur de rangements et d'étagères assorti.",
    featured: true,
  }),
  realisation({
    id: "bureau-angle-chene",
    title: "Bureau d'angle Chêne",
    category: "Bureau",
    photo: "bureau-02",
    materials: ["Effet chêne"],
    description:
      "Bureau d'angle effet chêne : plateau principal, caisson trois tiroirs et retour bas de rangement.",
    featured: false,
  }),
  realisation({
    id: "bureau-bois-habillage",
    title: "Bureau & Habillage bois",
    category: "Bureau",
    photo: "bureau-03",
    photos: ["bureau-04"],
    materials: ["Effet bois", "Miroir"],
    description:
      "Aménagement complet d'un bureau : murs habillés de bois avec portes intégrées, miroir, bureau et long meuble bas de rangement.",
    featured: false,
  }),
  realisation({
    id: "table-reunion-chene",
    title: "Table de réunion Chêne",
    category: "Bureau",
    photo: "bureau-05",
    materials: ["Effet chêne", "Métal"],
    description:
      "Grande table de réunion effet chêne sur piètement métal et rangements muraux assortis.",
    featured: false,
  }),
  realisation({
    id: "table-reunion-bois",
    title: "Table de réunion Bois",
    category: "Bureau",
    photo: "bureau-06",
    materials: ["Effet bois"],
    description:
      "Table de réunion effet bois à pieds panneaux, soubassement mural et meuble d'angle à étagères.",
    featured: false,
  }),
  realisation({
    id: "habillage-mural-chene",
    title: "Habillage mural Chêne",
    category: "Habillage mural",
    photo: "habillage-mural-01",
    photos: ["habillage-mural-02"],
    materials: ["Effet chêne"],
    description:
      "Mur entier habillé de larges panneaux effet chêne, mis en valeur par des spots encastrés. Présenté avec et sans meuble bas.",
    featured: true,
  }),
  realisation({
    id: "habillage-colonne-bois",
    title: "Habillage de colonne bois",
    category: "Habillage mural",
    photo: "habillage-mural-03",
    photos: ["habillage-mural-04"],
    materials: ["Effet bois"],
    description:
      "Colonne ou retour de mur habillé de panneaux bois horizontaux, du sol au plafond, pour réchauffer un salon ou une chambre.",
    featured: false,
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

/** Vrai si la fiche donne une taille chiffrée : « Sur mesure » n'est pas une taille standard. */
export const hasStandardSize = (product: Pick<Product, "dimensions">) =>
  /\d/.test(product.dimensions);

export const findProduct = (id: string, products: Product[]) =>
  products.find((product) => product.id === id);
