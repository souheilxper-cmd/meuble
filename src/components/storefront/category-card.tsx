import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { CATEGORY_DETAILS, type Category } from "@/data/products";

export function CategoryCard({ category }: { category: Category }) {
  const details = CATEGORY_DETAILS[category];
  return (
    <Link
      to="/catalogue"
      search={{ category, q: undefined }}
      className="group relative min-w-0 overflow-hidden rounded-[1.4rem] bg-card p-3 transition-all hover:-translate-y-1 hover:shadow-soft"
    >
      <div className="image-zoom relative aspect-[1.3/1] overflow-hidden rounded-[1rem]">
        <img
          src={details.image}
          alt={category}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <span className="glass-panel absolute left-3 top-3 rounded-full px-2.5 py-1 text-[9px] font-bold text-foreground">
          {details.number}
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-1 pb-1 pt-4">
        <div className="min-w-0">
          <h3 className="truncate text-[13px] font-extrabold">{category}</h3>
          <p className="mt-1 truncate text-[9px] text-muted-foreground">{details.subtitle}</p>
        </div>
        <span className="circle-button h-9 w-9 bg-background text-foreground group-hover:bg-primary group-hover:text-primary-foreground">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
