import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { CATEGORIES, CATEGORY_DETAILS, type Category } from "@/data/products";

const collections: {
  name: string;
  category: Category;
  number: string;
  description: string;
  material: string;
}[] = [
  {
    name: "Lignes naturelles",
    category: "Chambre",
    number: "01",
    description:
      "Chêne brossé, lin lavé et courbes délicates pour des chambres qui invitent au calme.",
    material: "Chêne · Lin · Laine",
  },
  {
    name: "Noyer profond",
    category: "Table TV",
    number: "02",
    description: "Le caractère du noyer et des lignes sculpturales pour ancrer les espaces de vie.",
    material: "Noyer · Laiton · Pierre",
  },
  {
    name: "Architecture douce",
    category: "Dressing",
    number: "03",
    description:
      "Des rangements graphiques et des transparences maîtrisées, dessinés au millimètre.",
    material: "Verre · Aluminium · MDF",
  },
];

export const Route = createFileRoute("/collections")({
  head: () => ({
    meta: [
      { title: "Collections & réalisations — Maison Nūr" },
      {
        name: "description",
        content:
          "Découvrez les collections signatures et les réalisations sur mesure de l'atelier Maison Nūr.",
      },
      { property: "og:title", content: "Les collections Maison Nūr" },
      {
        property: "og:description",
        content: "Trois histoires de matières, une même exigence de fabrication.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CollectionsPage,
});

function CollectionsPage() {
  return (
    <StorefrontShell>
      <section className="section-shell pt-8 sm:pt-12">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
          <div className="pb-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary">
              Nos collections signatures
            </p>
            <h1 className="display-title mt-6 text-7xl sm:text-9xl">
              La matière
              <br />
              <span className="text-primary">en héritage.</span>
            </h1>
            <p className="mt-7 max-w-md text-xs leading-6 text-muted-foreground">
              Des collections dessinées comme des histoires : une palette, une émotion et le temps
              pour bien faire.
            </p>
          </div>
          <div className="image-zoom h-[420px] rounded-[1.75rem] sm:h-[520px]">
            <img
              src="https://images.unsplash.com/photo-1594026112284-02bb6f3352fe?auto=format&fit=crop&w=1600&q=88"
              alt="Collection de mobilier contemporain en noyer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>
      <section className="section-shell mt-20 space-y-20 sm:mt-28">
        {collections.map((collection, index) => (
          <article
            key={collection.name}
            className={`grid overflow-hidden rounded-[1.75rem] bg-card lg:grid-cols-2 ${index % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}
          >
            <div className="image-zoom min-h-[350px] lg:min-h-[480px]">
              <img
                src={CATEGORY_DETAILS[collection.category].image}
                alt={collection.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-12 lg:p-14">
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-bold text-primary">{collection.number}</span>
                <span className="h-px w-10 bg-primary" />
                <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  {collection.material}
                </span>
              </div>
              <h2 className="display-title mt-6 text-5xl sm:text-6xl">{collection.name}</h2>
              <p className="mt-5 max-w-md text-xs leading-6 text-muted-foreground">
                {collection.description}
              </p>
              <Link
                to="/catalogue"
                search={{ category: collection.category, q: undefined }}
                className="pill-button mt-8 self-start bg-espresso text-espresso-foreground hover:bg-primary"
              >
                Explorer {collection.category} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </article>
        ))}
      </section>
      <section className="section-shell mt-24 sm:mt-32">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
              Cinq savoir-faire
            </p>
            <h2 className="display-title mt-4 text-5xl sm:text-6xl">Un univers à la fois</h2>
          </div>
          <ArrowUpRight className="h-7 w-7 text-primary" />
        </div>
        <div className="grid overflow-hidden rounded-[1.5rem] border border-border sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map((category, index) => (
            <Link
              key={category}
              to="/catalogue"
              search={{ category, q: undefined }}
              className="group flex items-center justify-between border-b border-border p-5 last:border-b-0 hover:bg-card sm:border-r sm:[&:nth-child(2n)]:border-r-0 lg:border-b-0 lg:[&:nth-child(2n)]:border-r lg:last:border-r-0"
            >
              <span>
                <span className="block text-[9px] text-muted-foreground">0{index + 1}</span>
                <span className="mt-2 block text-xs font-extrabold">{category}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-primary" />
            </Link>
          ))}
        </div>
      </section>
    </StorefrontShell>
  );
}
