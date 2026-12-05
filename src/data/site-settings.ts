import type { Product } from "@/data/products";

/**
 * Réglages d'affichage de la boutique, modifiables dans l'admin
 * (onglet « Page d'accueil ») et enregistrés dans la table site_settings.
 */
export type HomeSettings = {
  /** Texte du bandeau tout en haut du site (vide = bandeau masqué). */
  announcement: string;
  /** Grande image de la page d'accueil (URL). */
  heroImage: string;
  /** Carte mise en avant sur l'image d'accueil (« Nouvelle collection »). */
  spotlightEnabled: boolean;
  spotlightLabel: string;
  /** Produit de la carte ; null = premier produit « en vedette ». */
  spotlightProductId: string | null;
  /** Nombre de pièces dans « Notre sélection » (produits en vedette). */
  selectionCount: number;
};

export const DEFAULT_HERO_IMAGE =
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=90";

export const SELECTION_COUNTS = [4, 8, 12] as const;

export const DEFAULT_HOME_SETTINGS: HomeSettings = {
  announcement: "Livraison & installation partout en Tunisie · Devis sur mesure gratuit",
  heroImage: DEFAULT_HERO_IMAGE,
  spotlightEnabled: true,
  spotlightLabel: "Nouvelle collection",
  spotlightProductId: "mur-tv-marbre-led",
  selectionCount: 4,
};

const text = (value: unknown, fallback: string, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : fallback;

const isHttpUrl = (value: string) => /^https?:\/\/\S+$/i.test(value);

/** Lit des réglages venus de la base ou du navigateur, en gardant des valeurs sûres. */
export function homeSettingsFrom(value: unknown): HomeSettings {
  const data =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const defaults = DEFAULT_HOME_SETTINGS;
  const heroImage = text(data["heroImage"], defaults.heroImage, 600);
  const count = Number(data["selectionCount"]);
  const productId = data["spotlightProductId"];
  return {
    announcement: text(data["announcement"], defaults.announcement, 160),
    heroImage: isHttpUrl(heroImage) ? heroImage : defaults.heroImage,
    spotlightEnabled:
      typeof data["spotlightEnabled"] === "boolean"
        ? data["spotlightEnabled"]
        : defaults.spotlightEnabled,
    spotlightLabel:
      text(data["spotlightLabel"], defaults.spotlightLabel, 40) || defaults.spotlightLabel,
    spotlightProductId:
      typeof productId === "string" && productId
        ? productId.slice(0, 120)
        : productId === null
          ? null
          : defaults.spotlightProductId,
    selectionCount: (SELECTION_COUNTS as readonly number[]).includes(count)
      ? count
      : defaults.selectionCount,
  };
}

/** Produit affiché dans la carte d'accueil : celui choisi, sinon le premier en vedette. */
export function spotlightProduct(settings: HomeSettings, products: Product[]): Product | null {
  if (!settings.spotlightEnabled) return null;
  return (
    products.find((product) => product.id === settings.spotlightProductId) ??
    products.find((product) => product.featured) ??
    products[0] ??
    null
  );
}
