import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductDetails } from "@/components/storefront/product-details";
import { INITIAL_PRODUCTS, type Product } from "@/data/products";

// Boutique et compte simulés : on vérifie seulement l'affichage des photos.
vi.mock("@/store/shop", () => ({
  useShop: () => ({
    addToCart: vi.fn(),
    buyNow: vi.fn(),
    setCartPanel: vi.fn(),
    favorites: [],
    toggleFavorite: vi.fn(),
  }),
}));
vi.mock("@/store/account", () => ({ useAccount: () => ({ account: null }) }));

const product = (id: string) => INITIAL_PRODUCTS.find((item) => item.id === id) as Product;
const shown = () => screen.getByRole("img", { name: /^Cuisine Blanc & Noir vitrée, photo/ });

describe("fiche produit › galerie", () => {
  it("fait défiler les photos de la même pièce", () => {
    render(<ProductDetails product={product("cuisine-blanc-noir-vitree")} onClose={() => {}} />);
    expect(shown()).toHaveAccessibleName("Cuisine Blanc & Noir vitrée, photo 1 sur 3");
    expect(shown()).toHaveAttribute("src", "/produits/cuisine-03.webp");

    fireEvent.click(screen.getByRole("button", { name: "Photo suivante" }));
    expect(shown()).toHaveAttribute("src", "/produits/cuisine-04.webp");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Photo précédente" }));
    fireEvent.click(screen.getByRole("button", { name: "Photo précédente" }));
    expect(shown()).toHaveAccessibleName("Cuisine Blanc & Noir vitrée, photo 3 sur 3");

    fireEvent.click(screen.getByRole("button", { name: "Voir la photo 1" }));
    expect(shown()).toHaveAttribute("src", "/produits/cuisine-03.webp");
    expect(screen.getByRole("button", { name: "Voir la photo 1" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("revient à la première photo quand on ouvre un autre produit", () => {
    const { rerender } = render(
      <ProductDetails product={product("cuisine-blanc-noir-vitree")} onClose={() => {}} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Photo suivante" }));
    rerender(<ProductDetails product={product("lit-velours-dore")} onClose={() => {}} />);
    expect(screen.getByRole("img", { name: "Lit Velours Doré, photo 1 sur 2" })).toHaveAttribute(
      "src",
      "/produits/chambre-01.webp",
    );
  });

  it("n'affiche pas de navigation pour une seule photo", () => {
    render(<ProductDetails product={product("porte-acajou")} onClose={() => {}} />);
    expect(screen.getByRole("img", { name: "Porte Acajou" })).toHaveAttribute(
      "src",
      "/produits/porte-entree-10.webp",
    );
    expect(screen.queryByRole("button", { name: "Photo suivante" })).not.toBeInTheDocument();
  });

  it("signale les photos sur la carte produit", () => {
    const onDetails = vi.fn();
    render(<ProductCard product={product("cuisine-blanc-noir-vitree")} onDetails={onDetails} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Voir les 3 photos de Cuisine Blanc & Noir vitrée" }),
    );
    expect(onDetails).toHaveBeenCalledWith(product("cuisine-blanc-noir-vitree"));
    render(<ProductCard product={product("porte-acajou")} onDetails={onDetails} />);
    expect(
      screen.queryByRole("button", { name: /Voir les \d+ photos de Porte Acajou/ }),
    ).toBeNull();
  });
});
