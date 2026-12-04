import { describe, expect, it } from "vitest";
import { CATEGORIES, INITIAL_PRODUCTS } from "@/data/products";
import { filterCatalog } from "@/lib/catalog";

const baseFilters = { maxPrice: 20000, material: "Tous", sort: "selection" };

describe("Catalogue Maison Nūr", () => {
  it("contains 15 products, with three products in each of the five requested categories", () => {
    expect(INITIAL_PRODUCTS).toHaveLength(15);
    for (const category of CATEGORIES) {
      expect(INITIAL_PRODUCTS.filter((product) => product.category === category)).toHaveLength(3);
    }
  });

  it("preselects only the exact category chosen on the home page", () => {
    const result = filterCatalog(INITIAL_PRODUCTS, { ...baseFilters, category: "Dressing" });
    expect(result).toHaveLength(3);
    expect(result.every((product) => product.category === "Dressing")).toBe(true);
  });

  it("applies the maximum price in TND", () => {
    const result = filterCatalog(INITIAL_PRODUCTS, {
      ...baseFilters,
      maxPrice: 3000,
      sort: "price-asc",
    });
    expect(result.map((product) => product.id)).toEqual([
      "chambre-silo",
      "tv-strate",
      "tv-onde",
      "porte-origine",
    ]);
    expect(result.every((product) => product.price <= 3000)).toBe(true);
  });

  it("filters materials and sorts prices from low to high", () => {
    const result = filterCatalog(INITIAL_PRODUCTS, {
      ...baseFilters,
      material: "Chêne",
      sort: "price-asc",
    });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((product) => product.materials.includes("Chêne"))).toBe(true);
    expect(result.map((product) => product.price)).toEqual(
      [...result.map((product) => product.price)].sort((a, b) => a - b),
    );
  });
});
