import { Mail, MessageCircle, Phone, Search } from "lucide-react";
import type { MouseEventHandler } from "react";
import { telUrl, whatsappUrl } from "@/lib/contact";
import { cn } from "@/lib/utils";

/** Boutons WhatsApp / Appeler / E-mail pré-remplis pour joindre un client. */
export function ContactActions({
  phone,
  email,
  whatsappMessage,
  onWhatsApp,
}: {
  phone: string;
  email: string | null;
  whatsappMessage: string;
  onWhatsApp?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const whatsapp = whatsappUrl(phone, whatsappMessage);
  return (
    <div className="flex flex-wrap gap-2">
      {whatsapp ? (
        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          onClick={onWhatsApp}
          className="pill-button bg-success px-4 py-2.5 text-[11px] text-success-foreground hover:opacity-90"
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
      ) : (
        <span className="rounded-full bg-card px-4 py-2.5 text-[10px] text-muted-foreground">
          Numéro non reconnu pour WhatsApp
        </span>
      )}
      <a
        href={telUrl(phone)}
        className="pill-button border border-border px-4 py-2.5 text-[11px] hover:bg-card"
      >
        <Phone className="h-4 w-4" /> Appeler
      </a>
      {email && (
        <a
          href={`mailto:${email}`}
          className="pill-button border border-border px-4 py-2.5 text-[11px] hover:bg-card"
        >
          <Mail className="h-4 w-4" /> E-mail
        </a>
      )}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="admin-field h-12 pl-11"
      />
    </div>
  );
}

/** Pastilles de filtre par statut, avec le nombre d'éléments pour chacun. */
export function StatusFilter<T extends string>({
  statuses,
  value,
  onChange,
  counts,
  allLabel = "Tous",
}: {
  statuses: readonly T[];
  value: T | "all";
  onChange: (value: T | "all") => void;
  counts: Record<string, number>;
  allLabel?: string;
}) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const options: { id: T | "all"; label: string; count: number }[] = [
    { id: "all", label: allLabel, count: total },
    ...statuses.map((status) => ({ id: status, label: status, count: counts[status] ?? 0 })),
  ];
  return (
    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1" role="tablist">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          aria-selected={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-[10px] font-bold transition-colors",
            value === option.id
              ? "border-espresso bg-espresso text-espresso-foreground"
              : "border-border bg-popover text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
          <span
            className={cn(
              "grid h-4 min-w-4 place-items-center rounded-full px-1 text-[8px]",
              value === option.id ? "bg-espresso-foreground/15" : "bg-card",
            )}
          >
            {option.count}
          </span>
        </button>
      ))}
    </div>
  );
}

export const countBy = <T,>(items: T[], key: (item: T) => string) =>
  items.reduce<Record<string, number>>((counts, item) => {
    const id = key(item);
    counts[id] = (counts[id] ?? 0) + 1;
    return counts;
  }, {});
