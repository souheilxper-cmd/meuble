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

  return [...result].sort((a, b) =>
    filters.sort === "price-asc"
      ? a.price - b.price
      : filters.sort === "price-desc"
        ? b.price - a.price
        : filters.sort === "name"
          ? a.title.localeCompare(b.title)
          : Number(b.featured) - Number(a.featured),
  );
}
