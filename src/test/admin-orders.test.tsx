import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminOrders } from "@/components/admin/admin-orders";
import type { Order } from "@/data/orders";

// Boutique simulée : on vérifie l'écran admin sans base Supabase réelle.
const updateOrder = vi.hoisted(() => vi.fn(async () => {}));
const order = vi.hoisted((): Order => ({
  id: "commande-1",
  reference: "CMD-2026-01001",
  customer: {
    name: "Ines Ben Salah",
    phone: "22 418 630",
    email: null,
    city: "La Marsa",
    address: null,
  },
  items: [{ productId: "table-basse", title: "Table basse", quantity: 1, price: 1200 }],
  total: 1200,
  status: "En attente",
  notes: null,
  adminNotes: null,
  createdAt: "2026-12-02T08:45:00Z",
}));
vi.mock("@/store/shop", () => ({ useShop: () => ({ orders: [order], updateOrder }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("admin › message WhatsApp d'une commande", () => {
  it("suit le statut choisi, même pas encore enregistré", () => {
    render(<AdminOrders />);
    fireEvent.click(screen.getByRole("button", { name: `Voir ${order.reference}` }));
    const message = () => {
      const link = screen.getByRole("link", { name: "WhatsApp" }) as HTMLAnchorElement;
      expect(link.href).toMatch(/^https:\/\/wa\.me\/21622418630\?text=/);
      return decodeURIComponent(link.href.split("text=")[1]!);
    };
    expect(message()).toContain("Merci pour votre commande CMD-2026-01001");
    fireEvent.change(screen.getByLabelText("Statut de la commande"), {
      target: { value: "Livré" },
    });
    expect(message()).toContain("Votre commande a bien été livrée");
    expect(message()).not.toContain("date de livraison");
    expect(updateOrder).not.toHaveBeenCalled();
  });
});
