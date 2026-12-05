import { describe, expect, it } from "vitest";
import { DEMO_ORDERS, DEMO_QUOTES } from "@/data/orders";
import {
  CATEGORIES,
  INITIAL_PRODUCTS,
  priceLabel,
  shopCategories,
  startingPrice,
  type Product,
} from "@/data/products";
import { filterCatalog } from "@/lib/catalog";

const baseFilters = { maxPrice: 20000, material: "Tous", sort: "selection" };

describe("Catalogue BS Meuble", () => {
  it("ne contient que les 14 réalisations de l'atelier, une photo chacune, sur devis", () => {
    expect(INITIAL_PRODUCTS).toHaveLength(14);
    expect(new Set(INITIAL_PRODUCTS.map((product) => product.image)).size).toBe(14);
    for (const product of INITIAL_PRODUCTS) {
      expect(product.image).toMatch(/^\/produits\/[a-z-]+-\d{2}\.webp$/);
      expect(product).toMatchObject({ allowStandard: false, allowCustom: true, price: 0 });
    }
    const count = (category: string) =>
      INITIAL_PRODUCTS.filter((product) => product.category === category).length;
    expect(CATEGORIES.map(count)).toEqual([2, 9, 0, 1, 2]);
    expect(INITIAL_PRODUCTS.filter((product) => product.featured)).toHaveLength(8);
  });

  it("range les produits par catégorie, avec des identifiants uniques", () => {
    const order = INITIAL_PRODUCTS.map((product) => CATEGORIES.indexOf(product.category));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(INITIAL_PRODUCTS.map((product) => product.id)).size).toBe(
      INITIAL_PRODUCTS.length,
    );
  });

  it("ne montre dans la boutique que les catégories qui ont des produits", () => {
    expect(shopCategories(INITIAL_PRODUCTS)).toEqual([
      "Cuisine",
      "Porte d'entrée",
      "Dressing",
      "Table TV",
    ]);
    // Catalogue encore en chargement : toutes les catégories restent visibles.
    expect(shopCategories([])).toEqual([...CATEGORIES]);
  });

  it("preselects only the exact category chosen on the home page", () => {
    const result = filterCatalog(INITIAL_PRODUCTS, { ...baseFilters, category: "Porte d'entrée" });
    expect(result).toHaveLength(9);
    expect(result.every((product) => product.category === "Porte d'entrée")).toBe(true);
  });

  it("applies the maximum price in TND and puts sur-devis pieces after priced ones", () => {
    const priced = (id: string, price: number): Product => ({
      ...INITIAL_PRODUCTS[0]!,
      id,
      price,
      allowStandard: true,
    });
    const mixed = [...INITIAL_PRODUCTS, priced("a", 2500), priced("b", 1200), priced("c", 6000)];
    const asc = filterCatalog(mixed, { ...baseFilters, maxPrice: 3000, sort: "price-asc" });
    expect(asc.slice(0, 2).map((product) => product.id)).toEqual(["b", "a"]);
    expect(asc.slice(2)).toHaveLength(14);
    expect(asc.slice(2).every((product) => !product.allowStandard)).toBe(true);
    const desc = filterCatalog(mixed, { ...baseFilters, sort: "price-desc" });
    expect(desc.slice(0, 3).map((product) => product.id)).toEqual(["c", "a", "b"]);
  });

  it("filters materials", () => {
    const result = filterCatalog(INITIAL_PRODUCTS, { ...baseFilters, material: "Bois massif" });
    expect(result).toHaveLength(6);
    expect(result.every((product) => product.materials.includes("Bois massif"))).toBe(true);
  });
});

describe("prix affiché", () => {
  const product = (price: number, allowStandard: boolean) => ({ price, allowStandard });

  it("montre le prix fixe en vente standard", () => {
    expect(priceLabel(product(1180, true))).toMatch(/^1\s?180 DT$/);
  });

  it("montre « Sur devis » sans « dès 0 DT » quand il n'y a pas de prix de départ", () => {
    expect(priceLabel(product(0, false))).toBe("Sur devis");
    expect(startingPrice(product(0, false))).toBeNull();
    expect(priceLabel(product(4000, false))).toMatch(/^Sur devis · dès 4\s?000 DT$/);
  });
});

describe("données de démonstration", () => {
  it("ne pointent que vers des réalisations du catalogue", () => {
    const byId = new Map(INITIAL_PRODUCTS.map((product) => [product.id, product]));
    // Tout est sur devis : pas de commande à prix fixe dans la démo.
    expect(DEMO_ORDERS).toHaveLength(0);
    for (const quote of DEMO_QUOTES.filter((item) => item.productId)) {
      expect(byId.get(quote.productId!)).toMatchObject({
        title: quote.productTitle,
        category: quote.productCategory,
      });
    }
    const delivered = DEMO_QUOTES.filter((quote) => quote.status === "Livré");
    expect(delivered.length).toBeGreaterThan(0);
    expect(delivered.every((quote) => quote.quotedPrice && quote.deliveredAt)).toBe(true);
  });
});
