import type { Order, QuoteRequest } from "@/data/orders";
import { CATEGORIES, type Category, type Product } from "@/data/products";

/**
 * Chiffre d'affaires de la boutique. Le paiement se fait à la livraison : une
 * vente compte quand elle passe à « Livré », à la date de livraison.
 * - Commandes standard livrées : leur total.
 * - Devis sur-mesure livrés : le prix du devis (sans prix, ils ne comptent pas).
 */
export type Sale = {
  id: string;
  reference: string;
  kind: "Commande" | "Sur-mesure";
  amount: number;
  /** Date de livraison (ou, pour les anciennes lignes, dernière mise à jour). */
  date: string;
  /** Montants par catégorie ; null = catégorie inconnue. */
  parts: { category: Category | null; amount: number }[];
};

const IN_PROGRESS: readonly string[] = ["Confirmé", "En fabrication"];

const deliveryDate = (item: {
  deliveredAt?: string | null;
  updatedAt?: string;
  createdAt: string;
}) => item.deliveredAt ?? item.updatedAt ?? item.createdAt;

const asCategory = (value: string | null): Category | null =>
  value && (CATEGORIES as readonly string[]).includes(value) ? (value as Category) : null;

/** Ventes encaissées : commandes et devis sur-mesure livrés. */
export function deliveredSales(
  orders: Order[],
  quotes: QuoteRequest[],
  products: Product[],
): Sale[] {
  const categoryOf = (productId: string | null) =>
    products.find((product) => product.id === productId)?.category ?? null;
  const fromOrders = orders
    .filter((order) => order.status === "Livré")
    .map<Sale>((order) => ({
      id: order.id,
      reference: order.reference,
      kind: "Commande",
      amount: order.total,
      date: deliveryDate(order),
      parts: order.items.map((item) => ({
        category: categoryOf(item.productId),
        amount: item.price * item.quantity,
      })),
    }));
  const fromQuotes = quotes.flatMap<Sale>((quote) =>
    quote.status === "Livré" && quote.quotedPrice != null
      ? [
          {
            id: quote.id,
            reference: quote.reference,
            kind: "Sur-mesure",
            amount: quote.quotedPrice,
            date: deliveryDate(quote),
            parts: [
              {
                category: asCategory(quote.productCategory) ?? categoryOf(quote.productId),
                amount: quote.quotedPrice,
              },
            ],
          },
        ]
      : [],
  );
  return [...fromOrders, ...fromQuotes];
}

/** Devis livrés sans prix : ils manquent au chiffre d'affaires tant qu'on ne les chiffre pas. */
export const deliveredWithoutPrice = (quotes: QuoteRequest[]) =>
  quotes.filter((quote) => quote.status === "Livré" && quote.quotedPrice == null);

/** Ventes à venir : commandes et devis confirmés ou en fabrication. */
export function salesInProgress(orders: Order[], quotes: QuoteRequest[]) {
  const activeOrders = orders.filter((order) => IN_PROGRESS.includes(order.status));
  const activeQuotes = quotes.filter((quote) => IN_PROGRESS.includes(quote.status));
  return {
    amount:
      activeOrders.reduce((sum, order) => sum + order.total, 0) +
      activeQuotes.reduce((sum, quote) => sum + (quote.quotedPrice ?? 0), 0),
    orders: activeOrders.length,
    quotes: activeQuotes.length,
    unpriced: activeQuotes.filter((quote) => quote.quotedPrice == null).length,
  };
}

const MONTHS = [
  "Janv",
  "Févr",
  "Mars",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sept",
  "Oct",
  "Nov",
  "Déc",
];
const monthKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`;

/** Chiffre d'affaires livré des six derniers mois (le dernier = mois en cours). */
export function revenueByMonth(sales: Sale[], now = new Date()) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return { key: monthKey(date), month: MONTHS[date.getMonth()] ?? "", revenue: 0 };
  });
  for (const sale of sales) {
    const month = months.find((item) => item.key === monthKey(new Date(sale.date)));
    if (month) month.revenue += sale.amount;
  }
  return months;
}

/** Chiffre d'affaires livré par catégorie (« Autre » seulement s'il y en a). */
export function revenueByCategory(sales: Sale[]) {
  const totals = new Map<Category | "Autre", number>(CATEGORIES.map((category) => [category, 0]));
  for (const part of sales.flatMap((sale) => sale.parts)) {
    const key = part.category ?? "Autre";
    totals.set(key, (totals.get(key) ?? 0) + part.amount);
  }
  return [...totals]
    .filter(([category, value]) => category !== "Autre" || value > 0)
    .map(([category, value]) => ({ category, value }));
}
