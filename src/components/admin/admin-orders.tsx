import { useMemo, useState } from "react";
import { Eye, Loader2, MapPin, Save } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ContactActions, SearchField, StatusFilter, countBy } from "@/components/admin/admin-ui";
import { StatusBadge } from "@/components/admin/status-badge";
import { formatPrice } from "@/data/products";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/data/orders";
import { orderWhatsAppMessage } from "@/lib/contact";
import { formatDate, formatDateTime } from "@/lib/format";
import { useShop } from "@/store/shop";

export function AdminOrders() {
  const { orders, updateOrder } = useShop();
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = orders.find((order) => order.id === selectedId) ?? null;
  const counts = useMemo(() => countBy(orders, (order) => order.status), [orders]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter(
      (order) =>
        (status === "all" || order.status === status) &&
        (!query ||
          [order.reference, order.customer.name, order.customer.phone, order.customer.city]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    );
  }, [orders, status, search]);

  const changeStatus = async (order: Order, next: OrderStatus) => {
    try {
      await updateOrder(order.id, { status: next });
      toast.success(`${order.reference} : ${next}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Mise à jour impossible.");
    }
  };

  return (
    <div className="space-y-5">
      <SearchField
        value={search}
        onChange={setSearch}
        placeholder="Référence, client, téléphone…"
      />
      <StatusFilter statuses={ORDER_STATUSES} value={status} onChange={setStatus} counts={counts} />
      <div className="overflow-hidden rounded-[1.25rem] border border-border bg-popover">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="bg-card/50 text-[9px] uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Référence</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Articles</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-5 py-3 text-right font-semibold">Détails</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr key={order.id} className="border-t border-border/60 first:border-0">
                  <td className="px-5 py-4">
                    <p className="text-[11px] font-bold">{order.reference}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-[11px] font-bold">{order.customer.name}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">
                      {order.customer.phone}
                      {order.customer.city ? ` · ${order.customer.city}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="max-w-[220px] truncate text-[10px]">
                      {order.items.map((item) => `${item.title} × ${item.quantity}`).join(", ")}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-[11px] font-extrabold">
                    {formatPrice(order.total)}
                  </td>
                  <td className="px-4 py-4">
                    <select
                      value={order.status}
                      onChange={(event) =>
                        void changeStatus(order, event.target.value as OrderStatus)
                      }
                      aria-label={`Statut de ${order.reference}`}
                      className="admin-field w-[140px] cursor-pointer py-1 text-[10px]"
                    >
                      {ORDER_STATUSES.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedId(order.id)}
                      aria-label={`Voir ${order.reference}`}
                      className="ml-auto grid h-9 w-9 cursor-pointer place-items-center rounded-full hover:bg-card hover:text-primary"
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
          <p className="p-12 text-center text-xs text-muted-foreground">
            {orders.length
              ? "Aucune commande ne correspond à ces critères."
              : "Aucune commande pour le moment."}
          </p>
        )}
      </div>

      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-[1.5rem] bg-background p-6 sm:p-8">
          {selected && <OrderDetail key={selected.id} order={selected} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrderDetail({ order }: { order: Order }) {
  const { updateOrder } = useShop();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [adminNotes, setAdminNotes] = useState(order.adminNotes ?? "");
  const [saving, setSaving] = useState(false);
  const dirty = status !== order.status || adminNotes.trim() !== (order.adminNotes ?? "");

  const save = async () => {
    setSaving(true);
    try {
      await updateOrder(order.id, { status, adminNotes: adminNotes.trim() || null });
      toast.success(`Commande ${order.reference} mise à jour`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-card px-3 py-1.5 text-[9px] font-bold">Commande</span>
        <StatusBadge status={order.status} />
        <span className="text-[10px] text-muted-foreground">{formatDateTime(order.createdAt)}</span>
      </div>
      <DialogTitle className="mt-3 font-display text-4xl uppercase">{order.reference}</DialogTitle>
      <DialogDescription>Taille standard · paiement à la livraison</DialogDescription>

      <section className="mt-5 rounded-2xl bg-card p-5">
        <p className="text-sm font-extrabold">{order.customer.name}</p>
        <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
          <p>{order.customer.phone}</p>
          {order.customer.email && <p>{order.customer.email}</p>}
          {(order.customer.address || order.customer.city) && (
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3 w-3" />
              {[order.customer.address, order.customer.city].filter(Boolean).join(", ")}
            </p>
          )}
        </div>
        <div className="mt-4">
          <ContactActions
            phone={order.customer.phone}
            email={order.customer.email}
            // Le message suit le statut affiché, même pas encore enregistré.
            whatsappMessage={orderWhatsAppMessage({ ...order, status })}
          />
        </div>
      </section>

      <section className="mt-5">
        <h3 className="text-[10px] font-bold uppercase tracking-widest">Articles</h3>
        <div className="mt-3 space-y-2">
          {order.items.map((item) => (
            <div
              key={item.productId}
              className="flex items-center justify-between rounded-xl border border-border p-4 text-[11px]"
            >
              <span>
                {item.title} <span className="text-muted-foreground">× {item.quantity}</span>
              </span>
              <strong>{formatPrice(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>
        {order.notes && (
          <div className="mt-4 rounded-xl bg-sand/50 p-4">
            <p className="text-[9px] font-bold uppercase tracking-widest text-primary">
              Précisions du client
            </p>
            <p className="mt-2 whitespace-pre-line text-[11px] leading-5">{order.notes}</p>
          </div>
        )}
        <div className="mt-5 flex items-center justify-between border-t border-border pt-5">
          <span className="text-xs text-muted-foreground">Total</span>
          <strong className="text-lg">{formatPrice(order.total)}</strong>
        </div>
      </section>

      <div className="mt-5 grid gap-4">
        <label className="grid gap-2 text-[10px] font-bold">
          Statut de la commande
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as OrderStatus)}
            className="admin-field cursor-pointer"
          >
            {ORDER_STATUSES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-[10px] font-bold">
          Note interne
          <textarea
            value={adminNotes}
            onChange={(event) => setAdminNotes(event.target.value)}
            placeholder="Date de livraison prévue, acompte reçu…"
            className="admin-field min-h-20 resize-y"
          />
        </label>
        <button
          type="button"
          onClick={() => void save()}
          disabled={!dirty || saving}
          className="pill-button justify-self-end bg-primary text-primary-foreground disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Enregistrer
        </button>
      </div>
    </>
  );
}
