import { describe, expect, it } from "vitest";
import { withStatusPatch, type Order, type QuoteRequest } from "@/data/orders";
import { INITIAL_PRODUCTS } from "@/data/products";
import {
  deliveredSales,
  deliveredWithoutPrice,
  revenueByCategory,
  revenueByMonth,
  salesInProgress,
} from "@/lib/revenue";

const customer = { name: "Ines", phone: "22418630", email: null, city: "Tunis", address: null };
const tv = INITIAL_PRODUCTS.find((product) => product.category === "Table TV")!;

const order = (status: Order["status"], extra: Partial<Order> = {}): Order => ({
  id: `o-${status}`,
  reference: `CMD-${status}`,
  customer,
  items: [{ productId: tv.id, title: tv.title, quantity: 2, price: 1000 }],
  total: 2000,
  status,
  notes: null,
  adminNotes: null,
  createdAt: "2026-07-01T10:00:00Z",
  ...extra,
});

const quote = (
  status: QuoteRequest["status"],
  quotedPrice: number | null,
  extra: Partial<QuoteRequest> = {},
): QuoteRequest => ({
  id: `q-${status}-${quotedPrice}`,
  reference: `DEV-${status}`,
  source: "produit",
  productId: null,
  productTitle: "Dressing sur-mesure",
  productCategory: "Dressing",
  widthCm: 280,
  heightCm: 250,
  depthCm: 60,
  material: "Chêne massif",
  budget: null,
  notes: "",
  customer,
  quotedPrice,
  adminNotes: null,
  status,
  createdAt: "2026-07-01T10:00:00Z",
  updatedAt: "2026-07-02T10:00:00Z",
  ...extra,
});

describe("chiffre d'affaires", () => {
  it("compte seulement ce qui est livré : commandes et devis sur-mesure chiffrés", () => {
    const sales = deliveredSales(
      [order("Livré"), order("En attente"), order("Confirmé"), order("Annulé")],
      [quote("Livré", 9500), quote("Livré", null), quote("Devis envoyé", 4000)],
      INITIAL_PRODUCTS,
    );
    expect(sales.map((sale) => [sale.kind, sale.amount])).toEqual([
      ["Commande", 2000],
      ["Sur-mesure", 9500],
    ]);
  });

  it("signale les devis livrés sans prix", () => {
    expect(deliveredWithoutPrice([quote("Livré", null), quote("Livré", 100)])).toHaveLength(1);
  });

  it("place la vente au mois de livraison", () => {
    const sales = deliveredSales(
      [order("Livré", { deliveredAt: "2026-11-20T10:00:00Z" })],
      [quote("Livré", 9500, { deliveredAt: "2026-12-02T10:00:00Z" })],
      INITIAL_PRODUCTS,
    );
    const months = revenueByMonth(sales, new Date("2026-12-15T12:00:00Z"));
    expect(months.map((month) => month.revenue)).toEqual([0, 0, 0, 0, 2000, 9500]);
    expect(months.at(-1)?.month).toBe("Déc");
  });

  it("répartit par catégorie, sur-mesure compris", () => {
    const sales = deliveredSales(
      [order("Livré")],
      [quote("Livré", 9500), quote("Livré", 300, { productCategory: "Projet" })],
      INITIAL_PRODUCTS,
    );
    const byCategory = Object.fromEntries(
      revenueByCategory(sales).map((item) => [item.category, item.value]),
    );
    expect(byCategory).toMatchObject({ "Table TV": 2000, Dressing: 9500, Autre: 300 });
  });

  it("additionne les ventes en cours (confirmées ou en fabrication)", () => {
    expect(
      salesInProgress(
        [order("Confirmé"), order("En fabrication"), order("En attente")],
        [quote("Confirmé", 5000), quote("En fabrication", null), quote("Devis envoyé", 800)],
      ),
    ).toEqual({ amount: 9000, orders: 2, quotes: 2, unpriced: 1 });
  });

  it("date la livraison quand le statut passe à « Livré », et l'efface sinon", () => {
    const now = "2026-12-04T09:00:00Z";
    const delivered = withStatusPatch(order("En fabrication"), { status: "Livré" }, now);
    expect(delivered.deliveredAt).toBe(now);
    // Une simple note ne change pas la date.
    expect(withStatusPatch(delivered, { adminNotes: "ok" }, "2027-01-01").deliveredAt).toBe(now);
    expect(withStatusPatch(delivered, { status: "Confirmé" }, now).deliveredAt).toBeNull();
  });
});
