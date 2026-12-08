import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEMO_ORDERS, DEMO_QUOTES } from "@/data/orders";
import {
  CATEGORIES,
  CATEGORY_DETAILS,
  INITIAL_PRODUCTS,
  priceLabel,
  productPhotos,
  shopCategories,
  startingPrice,
  type Product,
} from "@/data/products";
import { filterCatalog } from "@/lib/catalog";

const baseFilters = { maxPrice: 20000, material: "Tous", sort: "selection" };

describe("Catalogue BS Meuble", () => {
  it("ne contient que les 45 réalisations de l'atelier, sur devis", () => {
    expect(INITIAL_PRODUCTS).toHaveLength(45);
    for (const product of INITIAL_PRODUCTS) {
      expect(product).toMatchObject({ allowStandard: false, allowCustom: true, price: 0 });
    }
    const count = (category: string) =>
      INITIAL_PRODUCTS.filter((product) => product.category === category).length;
    expect(CATEGORIES.map(count)).toEqual([4, 10, 12, 8, 4, 5, 2]);
    expect(INITIAL_PRODUCTS.filter((product) => product.featured)).toHaveLength(15);
  });

  it("montre chaque photo de public/produits une seule fois, plusieurs par produit si même pièce", () => {
    const photos = INITIAL_PRODUCTS.flatMap(productPhotos);
    expect(photos).toHaveLength(55);
    expect(new Set(photos).size).toBe(55);
    for (const url of photos) {
      expect(url).toMatch(/^\/produits\/[a-z-]+-\d{2}\.webp$/);
      expect(existsSync(`public${url}`), url).toBe(true);
    }
    const files = readdirSync("public/produits").map((file) => `/produits/${file}`);
    expect([...files].sort()).toEqual([...photos].sort());
    const withGallery = INITIAL_PRODUCTS.filter((product) => product.gallery.length);
    expect(withGallery.map((product) => [product.id, productPhotos(product).length])).toEqual([
      ["cuisine-blanc-noir-vitree", 3],
      ["lit-velours-dore", 2],
      ["chambre-capitonnee", 2],
      ["chambre-bois-massif", 2],
      ["lit-bois-tissu", 2],
      ["armoire-coulissante-miroir", 2],
      ["bureau-bois-habillage", 2],
      ["habillage-mural-chene", 2],
      ["habillage-colonne-bois", 2],
    ]);
    // Chaque univers a sa photo de l'atelier, utilisée par un produit.
    for (const category of CATEGORIES) {
      expect(photos).toContain(CATEGORY_DETAILS[category].image);
    }
  });

  it("assemble la photo principale et la galerie sans vide ni doublon", () => {
    expect(
      productPhotos({ image: "/a.webp", gallery: ["/b.webp", "", "/a.webp", "/b.webp"] }),
    ).toEqual(["/a.webp", "/b.webp"]);
    expect(productPhotos({ image: "", gallery: ["/b.webp"] })).toEqual(["/b.webp"]);
    // Produit enregistré avant les galeries.
    expect(productPhotos({ image: "/a.webp" })).toEqual(["/a.webp"]);
  });

  it("range les produits par catégorie, avec des identifiants uniques", () => {
    const order = INITIAL_PRODUCTS.map((product) => CATEGORIES.indexOf(product.category));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(INITIAL_PRODUCTS.map((product) => product.id)).size).toBe(
      INITIAL_PRODUCTS.length,
    );
  });

  it("ne montre dans la boutique que les catégories qui ont des produits", () => {
    expect(shopCategories(INITIAL_PRODUCTS)).toEqual([...CATEGORIES]);
    expect(
      shopCategories(INITIAL_PRODUCTS.filter((product) => product.category !== "Chambre")),
    ).not.toContain("Chambre");
    // Catalogue encore en chargement : toutes les catégories restent visibles.
    expect(shopCategories([])).toEqual([...CATEGORIES]);
  });

  it("preselects only the exact category chosen on the home page", () => {
    const result = filterCatalog(INITIAL_PRODUCTS, { ...baseFilters, category: "Porte d'entrée" });
    expect(result).toHaveLength(10);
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
    expect(asc.slice(2)).toHaveLength(45);
    expect(asc.slice(2).every((product) => !product.allowStandard)).toBe(true);
    const desc = filterCatalog(mixed, { ...baseFilters, sort: "price-desc" });
    expect(desc.slice(0, 3).map((product) => product.id)).toEqual(["c", "a", "b"]);
  });

  it("filters materials", () => {
    const result = filterCatalog(INITIAL_PRODUCTS, { ...baseFilters, material: "Bois massif" });
    expect(result).toHaveLength(7);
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
