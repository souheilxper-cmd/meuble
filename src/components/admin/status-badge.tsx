import type { OrderStatus, QuoteStatus } from "@/data/orders";
import { cn } from "@/lib/utils";

const STYLES: Record<OrderStatus | QuoteStatus, string> = {
  "En attente": "bg-sand text-espresso",
  "Devis envoyé": "bg-primary/15 text-primary",
  Confirmé: "bg-espresso text-espresso-foreground",
  "En fabrication": "bg-primary text-primary-foreground",
  Livré: "bg-success/15 text-success",
  Annulé: "bg-destructive/10 text-destructive",
};

export function StatusBadge({
  status,
  className,
}: {
  status: OrderStatus | QuoteStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-bold",
        STYLES[status],
        className,
      )}
    >
      {status}
    </span>
  );
}
