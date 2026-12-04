import { Link } from "@tanstack/react-router";
import { SHOP } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Logo BS Meuble (version claire pour les fonds sombres). */
export function Logo({
  light = false,
  size = "md",
  className,
}: {
  light?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <Link
      to="/"
      aria-label={`${SHOP.name}, accueil`}
      className={cn("group flex shrink-0 items-center", className)}
    >
      <img
        src={light ? SHOP.logo.light : SHOP.logo.dark}
        alt={`${SHOP.name} — ${SHOP.tagline}`}
        width={SHOP.logo.width}
        height={SHOP.logo.height}
        className={cn(
          "w-auto select-none transition-opacity group-hover:opacity-80",
          size === "lg" ? "h-[86px]" : "h-12 sm:h-[64px]",
        )}
        draggable={false}
      />
    </Link>
  );
}
