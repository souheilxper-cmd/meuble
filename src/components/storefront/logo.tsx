import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link
      to="/"
      aria-label="Maison Nūr, accueil"
      className={cn("group flex shrink-0 items-center gap-3", className)}
    >
      <span
        className={cn(
          "relative grid h-10 w-10 place-items-center rounded-xl transition-transform group-hover:-rotate-3",
          light ? "bg-espresso-foreground text-espresso" : "bg-espresso text-espresso-foreground",
        )}
      >
        <svg viewBox="0 0 28 28" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M5 23V10L14 4l9 6v13"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M10 23V13h8v10M7 23h14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="leading-none">
        <span
          className={cn(
            "block text-[15px] font-extrabold tracking-[0.16em]",
            light && "text-espresso-foreground",
          )}
        >
          MAISON NŪR
        </span>
        <span
          className={cn(
            "mt-1.5 block text-[8px] font-semibold uppercase tracking-[0.22em]",
            light ? "text-espresso-foreground/60" : "text-muted-foreground",
          )}
        >
          L'art d'habiter
        </span>
      </span>
    </Link>
  );
}
