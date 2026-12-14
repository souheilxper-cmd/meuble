import { useMemo, useState, type FormEvent } from "react";
import { Eye, Loader2, MapPin, Ruler, Save } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ContactActions, SearchField, StatusFilter, countBy } from "@/components/admin/admin-ui";
import { StatusBadge } from "@/components/admin/status-badge";
import { formatPrice, startingPrice } from "@/data/products";
import { QUOTE_STATUSES, type QuoteRequest, type QuoteStatus } from "@/data/orders";
import { formatCustomDimensions, quoteWhatsAppMessage } from "@/lib/contact";
import { formatDate, formatDateTime } from "@/lib/format";
import { useShop } from "@/store/shop";

const projectLabel = (quote: QuoteRequest) => {
  if (quote.productTitle) return quote.productTitle;
  const category = quote.productCategory ?? "sur-mesure";
  return /^projet/i.test(category) ? category : `Projet ${category}`;
};

export function AdminQuotes() {
  const { quotes } = useShop();
  const [status, setStatus] = useState<QuoteStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = quotes.find((quote) => quote.id === selectedId) ?? null;
  const counts = useMemo(() => countBy(quotes, (quote) => quote.status), [quotes]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return quotes.filter(
      (quote) =>
        (status === "all" || quote.status === status) &&
        (!query ||
          [
            quote.reference,
            quote.customer.name,
            quote.customer.phone,
            quote.customer.city,
            projectLabel(quote),
          ]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    );
  }, [quotes, status, search]);

  return (
    <div className="space-y-5">
      <SearchField
        value={search}
        onChange={setSearch}
        placeholder="Référence, client, téléphone, produit…"
      />
      <StatusFilter
        statuses={QUOTE_STATUSES}
        value={status}
        onChange={setStatus}
        counts={counts}
        allLabel="Toutes"
      />
      <div className="overflow-hidden rounded-[1.25rem] border border-border bg-popover">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="bg-card/50 text-[9px] uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Référence</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Projet</th>
                <th className="px-4 py-3 font-semibold">Dimensions</th>
                <th className="px-4 py-3 font-semibold">Prix du devis</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-5 py-3 text-right font-semibold">Détails</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((quote) => (
                <tr
                  key={quote.id}
                  onClick={() => setSelectedId(quote.id)}
                  className="cursor-pointer border-t border-border/60 transition-colors first:border-0 hover:bg-card/40"
                >
                  <td className="px-5 py-4">
                    <p className="text-[11px] font-bold">{quote.reference}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">
                      {formatDate(quote.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-[11px] font-bold">{quote.customer.name}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">
                      {quote.customer.phone}
                      {quote.customer.city ? ` · ${quote.customer.city}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="max-w-[200px] truncate text-[11px] font-bold">
                      {projectLabel(quote)}
                    </p>
                    <p className="mt-1 text-[9px] text-muted-foreground">
                      {quote.material ?? (quote.source === "contact" ? "Page contact" : "—")}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-[10px]">{formatCustomDimensions(quote) ?? "—"}</td>
                  <td className="px-4 py-4 text-[11px] font-extrabold">
                    {quote.quotedPrice != null ? (
                      formatPrice(quote.quotedPrice)
                    ) : (
                      <span className="font-semibold text-muted-foreground">À chiffrer</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={quote.status} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedId(quote.id);
                      }}
                      aria-label={`Ouvrir ${quote.reference}`}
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
            {quotes.length
              ? "Aucune demande ne correspond à ces critères."
              : "Aucune demande de devis pour le moment."}
          </p>
        )}
      </div>

      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-[1.5rem] bg-background p-6 sm:p-8">
          {selected && <QuoteDetail key={selected.id} quote={selected} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QuoteDetail({ quote }: { quote: QuoteRequest }) {
  const { products, updateQuote } = useShop();
  const product = quote.productId
    ? products.find((item) => item.id === quote.productId)
    : undefined;
  const [price, setPrice] = useState(quote.quotedPrice != null ? String(quote.quotedPrice) : "");
  const [status, setStatus] = useState<QuoteStatus>(quote.status);
  const [adminNotes, setAdminNotes] = useState(quote.adminNotes ?? "");
  const [saving, setSaving] = useState(false);

  const parsedPrice = price.trim() === "" ? null : Number(price.replace(",", "."));
  const priceInvalid = parsedPrice != null && (!Number.isFinite(parsedPrice) || parsedPrice < 0);
  const dirty =
    parsedPrice !== quote.quotedPrice ||
    status !== quote.status ||
    adminNotes.trim() !== (quote.adminNotes ?? "");

  const save = async (patch: Parameters<typeof updateQuote>[1], message: string) => {
    setSaving(true);
    try {
      await updateQuote(quote.id, patch);
      toast.success(message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (priceInvalid) return;
    void save(
      { quotedPrice: parsedPrice, status, adminNotes: adminNotes.trim() || null },
      `Devis ${quote.reference} mis à jour`,
    );
  };

  // Le message WhatsApp reprend le prix et le statut affichés, même pas encore enregistrés.
  const draft: QuoteRequest = { ...quote, status, quotedPrice: priceInvalid ? null : parsedPrice };

  const onWhatsApp = () => {
    // Envoyer un prix à un client « En attente » = le devis part : on le note.
    // Pour les autres statuts choisis, le message ne contient pas de prix.
    const sendsOffer = status === "En attente" || status === "Devis envoyé";
    if (sendsOffer && !priceInvalid && parsedPrice != null && quote.status === "En attente") {
      setStatus("Devis envoyé");
      void save(
        { quotedPrice: parsedPrice, status: "Devis envoyé", adminNotes: adminNotes.trim() || null },
        "Statut passé à « Devis envoyé »",
      );
    }
  };

  const dimensions = [
    ["Largeur", quote.widthCm],
    ["Hauteur", quote.heightCm],
    ["Profondeur", quote.depthCm],
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-card px-3 py-1.5 text-[9px] font-bold">
          {quote.source === "contact" ? "Page contact" : "Fiche produit"}
        </span>
        <StatusBadge status={quote.status} />
        <span className="text-[10px] text-muted-foreground">
          Reçue le {formatDateTime(quote.createdAt)}
        </span>
      </div>
      <DialogTitle className="mt-3 font-display text-4xl uppercase">{quote.reference}</DialogTitle>
      <DialogDescription>Demande de devis sur-mesure</DialogDescription>

      <section className="mt-5 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-4">
          {product?.image && (
            <img
              src={product.image}
              alt=""
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-widest text-primary">
              {quote.productCategory ?? "Projet"}
            </p>
            <p className="truncate text-sm font-extrabold">{projectLabel(quote)}</p>
            {product && (
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                Fiche : {[product.dimensions, startingPrice(product)].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
        {quote.widthCm != null || quote.heightCm != null || quote.depthCm != null ? (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {dimensions.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-background p-3 text-center">
                <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                  {label}
                </p>
                <p className="mt-1 text-base font-extrabold">
                  {value != null ? `${value} cm` : "—"}
                </p>
              </div>
            ))}
          </div>
        ) : null}
        <dl className="mt-4 grid gap-3 text-[11px] sm:grid-cols-2">
          {quote.material && (
            <div>
              <dt className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Bois / finition
              </dt>
              <dd className="mt-1 font-bold">{quote.material}</dd>
            </div>
          )}
          {quote.budget && (
            <div>
              <dt className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Budget indiqué
              </dt>
              <dd className="mt-1 font-bold">{quote.budget}</dd>
            </div>
          )}
        </dl>
        {quote.notes && (
          <div className="mt-4 rounded-xl bg-sand/50 p-4">
            <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-primary">
              <Ruler className="h-3 w-3" /> Notes du client
            </p>
            <p className="mt-2 whitespace-pre-line text-[11px] leading-5">{quote.notes}</p>
          </div>
        )}
      </section>

      <section className="mt-5">
        <h3 className="text-[10px] font-bold uppercase tracking-widest">Client</h3>
        <p className="mt-3 text-sm font-extrabold">{quote.customer.name}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span>{quote.customer.phone}</span>
          {quote.customer.city && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {quote.customer.city}
            </span>
          )}
          {quote.customer.email && <span>{quote.customer.email}</span>}
        </p>
        <div className="mt-4">
          <ContactActions
            phone={quote.customer.phone}
            email={quote.customer.email}
            whatsappMessage={quoteWhatsAppMessage(draft)}
            onWhatsApp={onWhatsApp}
          />
        </div>
      </section>

      <form
        onSubmit={submit}
        className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2"
      >
        <label className="grid gap-2 text-[10px] font-bold">
          Prix du devis (DT)
          <input
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="ex. 9800"
            aria-invalid={priceInvalid || undefined}
            className="admin-field"
          />
          {priceInvalid && <span className="text-destructive">Montant invalide</span>}
        </label>
        <label className="grid gap-2 text-[10px] font-bold">
          Statut
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as QuoteStatus)}
            className="admin-field cursor-pointer"
          >
            {QUOTE_STATUSES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-[10px] font-bold sm:col-span-2">
          Note interne
          <textarea
            value={adminNotes}
            onChange={(event) => setAdminNotes(event.target.value)}
            placeholder="Visible uniquement par l'équipe : métré, échanges, délais…"
            className="admin-field min-h-20 resize-y"
          />
        </label>
        <div className="flex items-center justify-between gap-3 sm:col-span-2">
          <p className="text-[10px] text-muted-foreground">
            Mis à jour le {formatDateTime(quote.updatedAt)}
          </p>
          <button
            type="submit"
            disabled={!dirty || saving || priceInvalid}
            className="pill-button bg-primary text-primary-foreground disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Enregistrer
          </button>
        </div>
      </form>
    </>
  );
}
