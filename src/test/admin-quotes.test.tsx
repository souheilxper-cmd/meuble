import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminQuotes } from "@/components/admin/admin-quotes";
import { DEMO_QUOTES, type QuoteRequest } from "@/data/orders";
import { INITIAL_PRODUCTS } from "@/data/products";

// Boutique simulée : on vérifie l'écran admin sans base Supabase réelle.
const shop = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/store/shop", () => ({ useShop: () => shop.value }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const updateQuote = vi.fn(async () => {});

function openQuote(patch: Partial<QuoteRequest>) {
  const quote: QuoteRequest = { ...DEMO_QUOTES[0]!, ...patch };
  shop.value = { quotes: [quote], products: INITIAL_PRODUCTS, updateQuote };
  render(<AdminQuotes />);
  fireEvent.click(screen.getByRole("button", { name: `Ouvrir ${quote.reference}` }));
  return quote;
}
const whatsappLink = () => screen.getByRole("link", { name: "WhatsApp" }) as HTMLAnchorElement;
const whatsappMessage = () => decodeURIComponent(whatsappLink().href.split("text=")[1]!);
const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => updateQuote.mockClear());

describe("admin › message WhatsApp d'un devis", () => {
  it("suit le statut choisi, même pas encore enregistré", () => {
    openQuote({ status: "Devis envoyé", quotedPrice: 9800 });
    expect(whatsappMessage()).toContain("Souhaitez-vous que nous lancions la fabrication ?");
    choose("Statut", "En fabrication");
    expect(whatsappMessage()).toContain("Votre projet est en cours de fabrication");
    expect(whatsappMessage()).not.toContain("Souhaitez-vous que nous lancions");
  });

  it("note « Devis envoyé » quand un prix part vers un client en attente", () => {
    const quote = openQuote({ status: "En attente", quotedPrice: null });
    choose("Prix du devis (DT)", "9800");
    expect(whatsappMessage()).toMatch(/9\s?800 DT/);
    fireEvent.click(whatsappLink());
    expect(updateQuote).toHaveBeenCalledWith(
      quote.id,
      expect.objectContaining({ quotedPrice: 9800, status: "Devis envoyé" }),
    );
  });

  it("ne remplace pas un autre statut choisi par « Devis envoyé »", () => {
    openQuote({ status: "En attente", quotedPrice: 9800 });
    choose("Statut", "Confirmé");
    expect(whatsappMessage()).toContain("Votre projet est bien confirmé");
    fireEvent.click(whatsappLink());
    expect(updateQuote).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Statut")).toHaveValue("Confirmé");
  });
});
