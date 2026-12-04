import { useId, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, Eye, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES, CATEGORY_DETAILS, formatPrice } from "@/data/products";
import {
  DEFAULT_HERO_IMAGE,
  SELECTION_COUNTS,
  homeSettingsFrom,
  spotlightProduct,
  type HomeSettings,
} from "@/data/site-settings";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";

const same = (a: HomeSettings, b: HomeSettings) => JSON.stringify(a) === JSON.stringify(b);
const isHttpUrl = (value: string) => /^https?:\/\/\S+$/i.test(value.trim());

/** Images proposées pour l'accueil : l'image d'origine et celles des univers. */
const HERO_CHOICES = [
  { label: "Salon (origine)", url: DEFAULT_HERO_IMAGE },
  ...CATEGORIES.map((category) => ({ label: category, url: CATEGORY_DETAILS[category].image })),
];

/**
 * Réglages de la page d'accueil : bandeau, image principale, carte
 * « Nouvelle collection » et taille de « Notre sélection ».
 */
export function AdminHomeSettings() {
  const { homeSettings, saveHomeSettings, products, mode } = useShop();
  const id = useId();
  const [draft, setDraft] = useState(homeSettings);
  const [base, setBase] = useState(homeSettings);
  const [saving, setSaving] = useState(false);

  // Réglages rechargés ou enregistrés : on les reprend, sauf modifications en cours.
  if (homeSettings !== base) {
    setBase(homeSettings);
    if (same(draft, base)) setDraft(homeSettings);
  }

  const dirty = !same(draft, homeSettings);
  const imageValid = isHttpUrl(draft.heroImage);
  const spotlight = spotlightProduct(draft, products);
  const chosenMissing =
    draft.spotlightEnabled &&
    draft.spotlightProductId !== null &&
    !products.some((product) => product.id === draft.spotlightProductId);

  const update = <K extends keyof HomeSettings>(key: K, value: HomeSettings[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const save = async () => {
    if (!imageValid) {
      toast.error("L'image d'accueil doit être une adresse web (https://…).");
      return;
    }
    setSaving(true);
    try {
      await saveHomeSettings(homeSettingsFrom(draft));
      toast.success("Page d'accueil mise à jour");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-5">
        <Panel
          title="Bandeau d'annonce"
          hint="Le texte affiché tout en haut de chaque page. Laissez vide pour le masquer."
        >
          <Input
            id={`${id}-announcement`}
            aria-label="Texte du bandeau d'annonce"
            value={draft.announcement}
            maxLength={160}
            onChange={(event) => update("announcement", event.target.value)}
            placeholder="Livraison & installation partout en Tunisie"
            className="h-11 rounded-xl bg-card"
          />
          <p className="mt-1.5 text-right text-[9px] text-muted-foreground">
            {draft.announcement.length}/160
          </p>
        </Panel>

        <Panel
          title="Image principale"
          hint="La grande photo à droite du titre. Choisissez une image proposée ou collez l'adresse d'une photo (https://…)."
        >
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {HERO_CHOICES.map((choice) => {
              const active = draft.heroImage === choice.url;
              return (
                <button
                  key={choice.url}
                  type="button"
                  onClick={() => update("heroImage", choice.url)}
                  aria-pressed={active}
                  title={choice.label}
                  className={cn(
                    "relative aspect-[4/3] cursor-pointer overflow-hidden rounded-xl border-2 transition-colors",
                    active ? "border-primary" : "border-transparent hover:border-border",
                  )}
                >
                  <img src={choice.url} alt={choice.label} className="h-full w-full object-cover" />
                  {active && (
                    <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <label
            htmlFor={`${id}-hero`}
            className="mt-4 block text-[10px] font-bold text-muted-foreground"
          >
            Adresse de l'image
          </label>
          <Input
            id={`${id}-hero`}
            value={draft.heroImage}
            maxLength={600}
            onChange={(event) => update("heroImage", event.target.value)}
            aria-invalid={!imageValid}
            placeholder="https://…"
            className="mt-1.5 h-11 rounded-xl bg-card font-mono text-[11px]"
          />
          {!imageValid && (
            <p className="mt-1.5 text-[10px] font-semibold text-destructive">
              Adresse invalide : elle doit commencer par https://
            </p>
          )}
        </Panel>

        <Panel
          title="Carte « Nouvelle collection »"
          hint="La petite carte posée sur l'image d'accueil. Un clic ouvre la fiche du produit choisi."
          action={
            <Switch
              checked={draft.spotlightEnabled}
              onCheckedChange={(checked) => update("spotlightEnabled", checked)}
              aria-label="Afficher la carte sur l'accueil"
            />
          }
        >
          <div
            className={cn(
              "grid gap-4 sm:grid-cols-[0.8fr_1.2fr]",
              !draft.spotlightEnabled && "pointer-events-none opacity-45",
            )}
          >
            <div>
              <label
                htmlFor={`${id}-label`}
                className="block text-[10px] font-bold text-muted-foreground"
              >
                Titre de la carte
              </label>
              <Input
                id={`${id}-label`}
                value={draft.spotlightLabel}
                maxLength={40}
                onChange={(event) => update("spotlightLabel", event.target.value)}
                placeholder="Nouvelle collection"
                className="mt-1.5 h-11 rounded-xl bg-card"
              />
            </div>
            <div>
              <p className="text-[10px] font-bold text-muted-foreground">Produit affiché</p>
              <Select
                value={draft.spotlightProductId ?? "auto"}
                onValueChange={(value) =>
                  update("spotlightProductId", value === "auto" ? null : value)
                }
              >
                <SelectTrigger
                  aria-label="Produit de la carte Nouvelle collection"
                  className="mt-1.5 h-11 rounded-xl bg-card text-xs"
                >
                  <SelectValue placeholder="Choisir un produit" />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  <SelectItem value="auto">Automatique (premier produit en vedette)</SelectItem>
                  {CATEGORIES.map((category) => {
                    const items = products.filter((product) => product.category === category);
                    if (!items.length) return null;
                    return (
                      <SelectGroup key={category}>
                        <SelectLabel className="text-[10px] uppercase tracking-wider text-primary">
                          {category}
                        </SelectLabel>
                        {items.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.title}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    );
                  })}
                </SelectContent>
              </Select>
              {chosenMissing && (
                <p className="mt-1.5 text-[10px] font-semibold text-destructive">
                  Ce produit n'existe plus : le premier produit en vedette est affiché à la place.
                </p>
              )}
            </div>
          </div>
        </Panel>

        <Panel
          title="Notre sélection"
          hint="Nombre de pièces affichées sur l'accueil. Choisissez lesquelles avec les interrupteurs « En vedette » plus bas."
        >
          <div
            role="radiogroup"
            aria-label="Nombre de pièces dans Notre sélection"
            className="inline-grid grid-cols-3 rounded-full border border-border bg-card p-1"
          >
            {SELECTION_COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                role="radio"
                aria-checked={draft.selectionCount === count}
                onClick={() => update("selectionCount", count)}
                className={cn(
                  "min-w-20 cursor-pointer rounded-full px-4 py-2 text-[11px] font-bold transition-colors",
                  draft.selectionCount === count
                    ? "bg-espresso text-espresso-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {count} pièces
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-6">
        <div className="overflow-hidden rounded-[1.25rem] border border-border bg-popover">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <p className="text-xs font-extrabold">Aperçu</p>
            <Link
              to="/"
              target="_blank"
              className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground hover:text-primary"
            >
              <Eye className="h-3.5 w-3.5" /> Ouvrir la boutique
            </Link>
          </div>
          {draft.announcement.trim() && (
            <p className="truncate bg-espresso px-3 py-1.5 text-center text-[7px] font-semibold uppercase tracking-[0.14em] text-espresso-foreground">
              {draft.announcement}
            </p>
          )}
          <div className="relative aspect-[4/3.6] bg-card">
            {imageValid && (
              <img
                src={draft.heroImage}
                alt="Aperçu de l'image d'accueil"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            {spotlight && (
              <div className="glass-panel absolute bottom-3 left-3 right-3 grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-2xl p-2.5 text-espresso shadow-float">
                <img src={spotlight.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="text-[7px] font-bold uppercase tracking-widest text-primary">
                    {draft.spotlightLabel.trim() || "Nouvelle collection"}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-extrabold">{spotlight.title}</p>
                  <p className="mt-0.5 text-[9px] font-bold">
                    {spotlight.allowStandard
                      ? formatPrice(spotlight.price)
                      : `Sur devis · dès ${formatPrice(spotlight.price)}`}
                  </p>
                </div>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-espresso text-espresso-foreground">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-[1.25rem] border border-border bg-popover p-5">
          <p
            className={cn(
              "text-[10px] font-bold",
              dirty ? "text-primary" : "text-muted-foreground",
            )}
          >
            {dirty ? "Modifications non enregistrées" : "Tout est enregistré"}
          </p>
          <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
            {mode === "local"
              ? "Mode démonstration : les réglages restent dans ce navigateur."
              : "Visible par tous les visiteurs dès l'enregistrement."}
          </p>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <button
              type="button"
              onClick={() => void save()}
              disabled={!dirty || saving || !imageValid}
              className="pill-button bg-primary text-primary-foreground hover:bg-espresso disabled:cursor-not-allowed disabled:opacity-45"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Enregistrer
            </button>
            <button
              type="button"
              onClick={() => setDraft(homeSettings)}
              disabled={!dirty || saving}
              aria-label="Annuler les modifications"
              title="Annuler les modifications"
              className="grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-border hover:bg-card disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Panel({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[1.25rem] border border-border bg-popover p-5 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-extrabold">{title}</h2>
          <p className="mt-1 max-w-xl text-[10px] leading-4 text-muted-foreground">{hint}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
