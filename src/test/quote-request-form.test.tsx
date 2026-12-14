import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QuoteRequestForm } from "@/components/storefront/quote-request-form";
import { INITIAL_PRODUCTS } from "@/data/products";

vi.mock("@/store/shop", () => ({ useShop: () => ({ submitQuote: vi.fn() }) }));
vi.mock("@/store/account", () => ({ useAccount: () => ({ account: null }) }));

const renderForm = (dimensions: string) =>
  render(
    <QuoteRequestForm
      product={{ ...INITIAL_PRODUCTS[0]!, dimensions }}
      onBack={() => {}}
      onSubmitted={() => {}}
    />,
  );

describe("formulaire de devis › modèle de référence", () => {
  it("n'annonce pas de taille standard pour un produit sur mesure", () => {
    renderForm("Sur mesure");
    expect(screen.getByText(INITIAL_PRODUCTS[0]!.title)).toBeInTheDocument();
    expect(screen.queryByText(/Standard :/)).not.toBeInTheDocument();
  });

  it("rappelle la taille standard quand elle est chiffrée", () => {
    renderForm("L 240 × H 200 × P 40 cm");
    expect(screen.getByText("Standard : L 240 × H 200 × P 40 cm")).toBeInTheDocument();
  });
});
