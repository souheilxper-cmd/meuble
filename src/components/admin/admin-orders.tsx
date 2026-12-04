import { useMemo, useState } from "react";
import { Eye, Mail, MapPin, Phone, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/data/products";
import { useShop, type Order, type OrderStatus } from "@/store/shop";
import { cn } from "@/lib/utils";

const statuses: OrderStatus[] = ["En attente", "En fabrication", "Livré", "Annulé"];

export function AdminOrders() {
  const { orders, updateOrderStatus } = useShop();
  const [filter, setFilter] = useState("Tous");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const filtered = useMemo(
    () =>
      orders.filter(
        (order) =>
          (filter === "Tous" || order.type === filter) &&
          `${order.id} ${order.customer.name}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [orders, filter, search],
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Référence ou client..."
            className="admin-field h-12 pl-11"
          />
        </div>
        <div className="flex rounded-full border border-border bg-popover p-1">
          {["Tous", "Commande", "Devis"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={cn(
                "cursor-pointer rounded-full px-4 py-2 text-[10px] font-bold",
                filter === item ? "bg-espresso text-espresso-foreground" : "text-muted-foreground",
              )}
            >
              {item === "Commande" ? "Commandes" : item === "Devis" ? "Devis" : item}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-[1.25rem] border border-border bg-popover">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="bg-card/50 text-[9px] uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Référence</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Montant</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-5 py-3 text-right font-semibold">Détails</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr key={order.id} className="border-t border-border/60 first:border-0">
                  <td className="px-5 py-4">
                    <p className="text-[11px] font-bold">{order.id}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">{order.createdAt}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-[11px] font-bold">{order.customer.name}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">{order.customer.phone}</p>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[9px] font-bold",
                        order.type === "Devis" ? "bg-sand text-espresso" : "bg-card",
                      )}
                    >
                      {order.type}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-[11px] font-extrabold">
                    {order.total ? formatPrice(order.total) : "À chiffrer"}
                  </td>
                  <td className="px-4 py-4">
                    <select
                      value={order.status}
                      onChange={(event) =>
                        updateOrderStatus(order.id, event.target.value as OrderStatus)
                      }
                      className="admin-field w-[135px] cursor-pointer py-1 text-[10px]"
                    >
                      {statuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(order)}
                      aria-label={`Voir ${order.id}`}
                      className="grid h-9 w-9 cursor-pointer place-items-center rounded-full hover:bg-card hover:text-primary"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <p className="p-12 text-center text-xs text-muted-foreground">Aucune demande trouvée.</p>
        )}
      </div>
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-[1.5rem] bg-background p-6 sm:p-8">
          {selected && (
            <>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-card px-3 py-1.5 text-[9px] font-bold">
                  {selected.type}
                </span>
                <span className="text-[10px] text-muted-foreground">{selected.createdAt}</span>
              </div>
              <DialogTitle className="mt-3 font-display text-4xl uppercase">
                {selected.id}
              </DialogTitle>
              <DialogDescription>Détails du client et de sa demande</DialogDescription>
              <div className="mt-5 rounded-2xl bg-card p-5">
                <p className="text-sm font-extrabold">{selected.customer.name}</p>
                <div className="mt-4 space-y-3 text-[11px] text-muted-foreground">
                  <a
                    href={`tel:${selected.customer.phone}`}
                    className="flex items-center gap-3 hover:text-primary"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    {selected.customer.phone}
                  </a>
                  <a
                    href={`mailto:${selected.customer.email}`}
                    className="flex items-center gap-3 hover:text-primary"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {selected.customer.email}
                  </a>
                  {selected.customer.address && (
                    <p className="flex items-center gap-3">
                      <MapPin className="h-3.5 w-3.5" />
                      {selected.customer.address}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-5">
                <h3 className="text-[10px] font-bold uppercase tracking-widest">
                  Articles & projet
                </h3>
                {selected.items.length ? (
                  <div className="mt-3 space-y-2">
                    {selected.items.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between rounded-xl border border-border p-4 text-[11px]"
                      >
                        <span>
                          {item.title}{" "}
                          <span className="text-muted-foreground">× {item.quantity}</span>
                        </span>
                        <strong>{formatPrice(item.price * item.quantity)}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-muted-foreground">Projet d'agencement global</p>
                )}
                {selected.notes && (
                  <div className="mt-4 rounded-xl bg-sand/50 p-4">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-primary">
                      Notes du client
                    </p>
                    <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                      {selected.notes}
                    </p>
                  </div>
                )}
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-border pt-5">
                <span className="text-xs text-muted-foreground">Total estimé</span>
                <strong className="text-lg">
                  {selected.total ? formatPrice(selected.total) : "À chiffrer"}
                </strong>
              </div>
              <label className="mt-5 block text-[10px] font-bold">
                Statut de la demande
                <select
                  value={selected.status}
                  onChange={(event) => {
                    const status = event.target.value as OrderStatus;
                    updateOrderStatus(selected.id, status);
                    setSelected({ ...selected, status });
                  }}
                  className="admin-field mt-2"
                >
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
