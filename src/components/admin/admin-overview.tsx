import { AlertTriangle, Banknote, Hammer, Inbox, PackageOpen } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatusBadge } from "@/components/admin/status-badge";
import { formatPrice } from "@/data/products";
import type { OrderStatus, QuoteStatus } from "@/data/orders";
import { formatDate } from "@/lib/format";
import {
  deliveredSales,
  deliveredWithoutPrice,
  revenueByCategory,
  revenueByMonth,
  salesInProgress,
} from "@/lib/revenue";
import { useShop } from "@/store/shop";

type Activity = {
  id: string;
  reference: string;
  name: string;
  createdAt: string;
  kind: "Commande" | "Devis";
  amount: number | null;
  status: OrderStatus | QuoteStatus;
};

export function AdminOverview() {
  const { orders, quotes: quoteRequests, products } = useShop();
  // Paiement à la livraison : seules les ventes livrées comptent (voir lib/revenue).
  const sales = deliveredSales(orders, quoteRequests, products);
  const revenue = sales.reduce((sum, sale) => sum + sale.amount, 0);
  const monthlyRevenue = revenueByMonth(sales);
  const thisMonth = monthlyRevenue.at(-1)?.revenue ?? 0;
  const deliveredOrders = sales.filter((sale) => sale.kind === "Commande").length;
  const deliveredQuotes = sales.length - deliveredOrders;
  const unpricedDelivered = deliveredWithoutPrice(quoteRequests);
  const progress = salesInProgress(orders, quoteRequests);
  const pendingOrders = orders.filter((order) => order.status === "En attente").length;
  const pendingQuotes = quoteRequests.filter((quote) => quote.status === "En attente").length;
  const salesByCategory = revenueByCategory(sales).map((item) => ({
    category:
      item.category === "Porte d'entrée"
        ? "Portes"
        : item.category === "Table TV"
          ? "Meubles TV"
          : item.category,
    value: item.value,
  }));
  const best = [...salesByCategory].sort((a, b) => b.value - a.value)[0];
  const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;
  const stats = [
    {
      label: "Chiffre d'affaires",
      value: formatPrice(revenue),
      note: `${formatPrice(thisMonth)} ce mois-ci · ${plural(deliveredOrders, "commande")} et ${deliveredQuotes} sur-mesure livrés`,
      icon: Banknote,
    },
    {
      label: "En cours",
      value: formatPrice(progress.amount),
      note:
        `${plural(progress.orders, "commande")} et ${progress.quotes} devis confirmés ou en fabrication` +
        (progress.unpriced ? ` · ${progress.unpriced} sans prix` : ""),
      icon: Hammer,
    },
    {
      label: "À traiter",
      value: String(pendingOrders + pendingQuotes),
      note: `${plural(pendingOrders, "commande")} à confirmer · ${pendingQuotes} devis à chiffrer`,
      icon: Inbox,
    },
    {
      label: "Meilleure catégorie",
      value: best?.value ? best.category : "—",
      note: best?.value ? formatPrice(best.value) : "Aucune vente livrée pour l'instant",
      icon: PackageOpen,
    },
  ];
  const recent: Activity[] = [
    ...orders.map((order) => ({
      id: order.id,
      reference: order.reference,
      name: order.customer.name,
      createdAt: order.createdAt,
      kind: "Commande" as const,
      amount: order.total,
      status: order.status,
    })),
    ...quoteRequests.map((quote) => ({
      id: quote.id,
      reference: quote.reference,
      name: quote.customer.name,
      createdAt: quote.createdAt,
      kind: "Devis" as const,
      amount: quote.quotedPrice,
      status: quote.status,
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {unpricedDelivered.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-[11px] leading-5"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            <strong>
              {unpricedDelivered.length === 1
                ? "1 devis livré n'a pas de prix"
                : `${unpricedDelivered.length} devis livrés n'ont pas de prix`}
            </strong>{" "}
            ({unpricedDelivered.map((quote) => quote.reference).join(", ")}) : ajoutez le prix final
            dans « Demandes de devis » pour le compter dans le chiffre d'affaires.
          </p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-[1.25rem] border border-border bg-popover p-5 shadow-soft"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-card text-primary">
                <stat.icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-5 text-[10px] font-semibold text-muted-foreground">{stat.label}</p>
            <p className="mt-1.5 truncate text-2xl font-extrabold tracking-tight">{stat.value}</p>
            <p className="mt-2 text-[9px] leading-4 text-muted-foreground">{stat.note}</p>
          </article>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <article className="min-w-0 rounded-[1.25rem] border border-border bg-popover p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold">Évolution du chiffre d'affaires</h2>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Ventes livrées (commandes et sur-mesure), au mois de la livraison
              </p>
            </div>
            <span className="rounded-full bg-card px-3 py-1.5 text-[9px] font-bold">6 mois</span>
          </div>
          <div className="mt-6 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyRevenue} margin={{ top: 5, right: 10, bottom: 0, left: -15 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                  tickFormatter={(value) => `${Number(value) / 1000}k`}
                />
                <Tooltip
                  formatter={(value) => formatPrice(Number(value))}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "12px",
                    fontSize: "11px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="var(--primary)"
                  strokeWidth={3}
                  dot={{ fill: "var(--primary)", strokeWidth: 3, stroke: "var(--popover)", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="min-w-0 rounded-[1.25rem] border border-border bg-popover p-5 sm:p-6">
          <h2 className="text-sm font-extrabold">Ventes par catégorie</h2>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Chiffre d'affaires livré, sur-mesure compris
          </p>
          <div className="mt-6 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByCategory} layout="vertical" margin={{ left: 8, right: 8 }}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  width={65}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                />
                <Tooltip
                  formatter={(value) => formatPrice(Number(value))}
                  cursor={{ fill: "var(--card)" }}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "12px",
                    fontSize: "11px",
                  }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={18}>
                  {salesByCategory.map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={
                        best?.value && entry.category === best.category
                          ? "var(--primary)"
                          : "var(--sand)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>
      <article className="overflow-hidden rounded-[1.25rem] border border-border bg-popover">
        <div className="flex items-center justify-between px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-sm font-extrabold">Activité récente</h2>
            <p className="mt-1 text-[10px] text-muted-foreground">
              Les dernières commandes et demandes
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-y border-border bg-card/50 text-[9px] uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-3 font-semibold">Référence</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-6 py-3 text-right font-semibold">Statut</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((item) => (
                <tr key={item.id} className="border-b border-border/60 last:border-0">
                  <td className="px-6 py-4 text-[11px] font-bold">{item.reference}</td>
                  <td className="px-4 py-4">
                    <p className="text-[11px] font-bold">{item.name}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">
                      {formatDate(item.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-[10px]">{item.kind}</td>
                  <td className="px-4 py-4 text-[11px] font-bold">
                    {item.amount != null ? formatPrice(item.amount) : "À chiffrer"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}
