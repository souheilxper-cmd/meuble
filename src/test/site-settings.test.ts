import { describe, expect, it } from "vitest";
import { INITIAL_PRODUCTS } from "@/data/products";
import {
  DEFAULT_HERO_IMAGE,
  DEFAULT_HOME_SETTINGS,
  homeSettingsFrom,
  spotlightProduct,
} from "@/data/site-settings";
import { shopWhatsAppForProduct } from "@/lib/contact";

describe("réglages de la page d'accueil", () => {
  it("garde les valeurs par défaut quand la base est vide", () => {
    expect(homeSettingsFrom({})).toEqual(DEFAULT_HOME_SETTINGS);
    expect(homeSettingsFrom(null)).toEqual(DEFAULT_HOME_SETTINGS);
    expect(homeSettingsFrom(["pas", "un", "objet"])).toEqual(DEFAULT_HOME_SETTINGS);
  });

  it("refuse une image qui n'est pas une adresse web et un nombre hors liste", () => {
    const settings = homeSettingsFrom({
      heroImage: "javascript:alert(1)",
      selectionCount: 7,
      announcement: "  Soldes d'hiver  ",
    });
    expect(settings.heroImage).toBe(DEFAULT_HERO_IMAGE);
    expect(settings.selectionCount).toBe(4);
    expect(settings.announcement).toBe("Soldes d'hiver");
  });

  it("accepte un bandeau vide (bandeau masqué) et le choix automatique", () => {
    const settings = homeSettingsFrom({ announcement: "", spotlightProductId: null });
    expect(settings.announcement).toBe("");
    expect(settings.spotlightProductId).toBeNull();
  });

  it("choisit le produit de la carte « Nouvelle collection »", () => {
    const chosen = INITIAL_PRODUCTS[3]!;
    expect(
      spotlightProduct(
        { ...DEFAULT_HOME_SETTINGS, spotlightProductId: chosen.id },
        INITIAL_PRODUCTS,
      )?.id,
    ).toBe(chosen.id);
    // Produit supprimé : premier produit en vedette.
    const fallback = spotlightProduct(
      { ...DEFAULT_HOME_SETTINGS, spotlightProductId: "supprime" },
      INITIAL_PRODUCTS,
    );
    expect(fallback?.featured).toBe(true);
    // Carte désactivée.
    expect(
      spotlightProduct({ ...DEFAULT_HOME_SETTINGS, spotlightEnabled: false }, INITIAL_PRODUCTS),
    ).toBeNull();
  });
});

describe("bouton WhatsApp des produits", () => {
  it("ouvre la conversation avec le numéro de la boutique", () => {
    const product = INITIAL_PRODUCTS[0]!;
    const url = shopWhatsAppForProduct(product);
    expect(url).toMatch(/^https:\/\/wa\.me\/21629061059\?text=/);
    expect(decodeURIComponent(url!.split("text=")[1]!)).toContain(product.title);
  });

  it("ne cite les dimensions standard que si le produit a de vraies mesures", () => {
    const messageFor = (dimensions: string) => {
      const url = shopWhatsAppForProduct({ ...INITIAL_PRODUCTS[0]!, dimensions });
      return decodeURIComponent(url!.split("text=")[1]!);
    };
    expect(messageFor("Sur mesure")).not.toContain("Dimensions standard");
    expect(messageFor("L 240 × H 200 × P 40 cm")).toContain(
      "Dimensions standard : L 240 × H 200 × P 40 cm.",
    );
  });
});
