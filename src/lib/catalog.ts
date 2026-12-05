import type { Category, Product } from "@/data/products";

export type CatalogFilters = {
  category?: Category | undefined;
  q?: string | undefined;
  maxPrice: number;
  material: string;
  sort: string;
};

export function filterCatalog(products: Product[], filters: CatalogFilters) {
  const query = filters.q?.toLowerCase().trim();
  const result = products.filter(
    (product) =>
      (!filters.category || product.category === filters.category) &&
      (!query ||
        `${product.title} ${product.category} ${product.materials.join(" ")}`
          .toLowerCase()
          .includes(query)) &&
      product.price <= filters.maxPrice &&
      (filters.material === "Tous" || product.materials.includes(filters.material)),
  );

  // Tri par prix : les pièces sur devis sans prix de départ (0 DT) passent après celles qui ont un prix.
  const unpriced = (product: Product) => Number(product.price <= 0);
  return [...result].sort((a, b) =>
    filters.sort === "price-asc"
      ? unpriced(a) - unpriced(b) || a.price - b.price
      : filters.sort === "price-desc"
        ? unpriced(a) - unpriced(b) || b.price - a.price
        : filters.sort === "name"
          ? a.title.localeCompare(b.title)
          : Number(b.featured) - Number(a.featured),
  );
}
