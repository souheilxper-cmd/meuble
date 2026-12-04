import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  ClipboardList,
  PackageOpen,
  TimerReset,
} from "lucide-react";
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
import { CATEGORIES, formatPrice } from "@/data/products";
import { useShop } from "@/store/shop";

const monthlyRevenue = [
  { month: "Juil", revenue: 18400 },
  { month: "Août", revenue: 22100 },
  { month: "Sept", revenue: 30800 },
  { month: "Oct", revenue: 26700 },
  { month: "Nov", revenue: 38900 },
  { month: "Déc", revenue: 33750 },
];

export function AdminOverview() {
  const { orders, products } = useShop();
  const validOrders = orders.filter(
    (order) => order.type === "Commande" && order.status !== "Annulé",
  );
  const revenue = validOrders.reduce((sum, order) => sum + order.total, 0);
  const quotes = orders.filter(
    (order) => order.type === "Devis" && order.status === "En attente",
  ).length;
  const salesByCategory = CATEGORIES.map((category) => ({
    category:
      category === "Porte d'entrée" ? "Portes" : category === "Table TV" ? "Meubles TV" : category,
    value: validOrders
      .flatMap((order) => order.items)
      .filter(
        (item) => products.find((product) => product.id === item.productId)?.category === category,
      )
      .reduce((sum, item) => sum + item.price * item.quantity, 0),
  }));
  const best = [...salesByCategory].sort((a, b) => b.value - a.value)[0];
  const stats = [
    {
      label: "Chiffre d'affaires",
      value: formatPrice(revenue),
      note: "+12,4 % ce mois",
      icon: Banknote,
      up: true,
    },
    {
      label: "Commandes",
      value: String(validOrders.length),
      note: "+2 cette semaine",
      icon: ClipboardList,
      up: true,
    },
    {
      label: "Devis en attente",
      value: String(quotes),
      note: "À traiter sous 24 h",
      icon: TimerReset,
      up: false,
    },
    {
      label: "Meilleure catégorie",
      value: best?.value ? best.category : "Cuisine",
      note: best?.value ? formatPrice(best.value) : "0 DT",
      icon: PackageOpen,
      up: true,
    },
  ];
  const recent = orders.slice(0, 5);

  return (
    <div className="space-y-6">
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
              {stat.label !== "Devis en attente" && (
                <span
                  className={`flex items-center gap-1 text-[9px] font-bold ${stat.up ? "text-success" : "text-muted-foreground"}`}
                >
                  {stat.up ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                </span>
              )}
            </div>
            <p className="mt-5 text-[10px] font-semibold text-muted-foreground">{stat.label}</p>
            <p className="mt-1.5 truncate text-2xl font-extrabold tracking-tight">{stat.value}</p>
            <p className="mt-2 text-[9px] text-muted-foreground">
              {stat.note || "+2 cette semaine"}
            </p>
          </article>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <article className="min-w-0 rounded-[1.25rem] border border-border bg-popover p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold">Évolution du chiffre d'affaires</h2>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Revenus des six derniers mois
              </p>
            </div>
            <span className="rounded-full bg-card px-3 py-1.5 text-[9px] font-bold">2026</span>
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
            Répartition du chiffre d'affaires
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
                  {salesByCategory.map((entry, index) => (
                    <Cell
                      key={entry.category}
                      fill={index === 0 ? "var(--primary)" : "var(--sand)"}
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
              {recent.map((order) => (
                <tr key={order.id} className="border-b border-border/60 last:border-0">
                  <td className="px-6 py-4 text-[11px] font-bold">{order.id}</td>
                  <td className="px-4 py-4">
                    <p className="text-[11px] font-bold">{order.customer.name}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">{order.createdAt}</p>
                  </td>
                  <td className="px-4 py-4 text-[10px]">{order.type}</td>
                  <td className="px-4 py-4 text-[11px] font-bold">
                    {order.total ? formatPrice(order.total) : "À chiffrer"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="rounded-full bg-card px-3 py-1.5 text-[9px] font-bold">
                      {order.status}
                    </span>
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
