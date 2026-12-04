import { useMemo, useState, type FormEvent } from "react";
import { Edit3, ImagePlus, Loader2, PackageOpen, PackagePlus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  CATEGORIES,
  formatPrice,
  type Category,
  type Product,
  type StockStatus,
} from "@/data/products";
import { useShop } from "@/store/shop";

const emptyProduct: Product = {
  id: "",
  title: "",
  category: "Cuisine",
  price: 0,
  dimensions: "",
  materials: [],
  image: "",
  description: "",
  stock: "En stock",
  featured: false,
  allowStandard: true,
  allowCustom: true,
};

/** Identifiant lisible : « Cuisine Néroli » → « cuisine-neroli-4821 ». */
const slugify = (title: string) => {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "meuble"}-${Date.now().toString().slice(-4)}`;
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Opération impossible, réessayez.";

export function AdminProducts() {
  const { products, mode, catalogStatus, saveProduct, deleteProduct, importStarterCatalog } =
    useShop();
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tous");
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const filtered = useMemo(
    () =>
      products.filter(
        (product) =>
          (category === "Tous" || product.category === category) &&
          product.title.toLowerCase().includes(search.toLowerCase()),
      ),
    [products, category, search],
  );

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    if (!editing.allowStandard && !editing.allowCustom) {
      toast.error("Activez au moins un mode de vente : standard ou sur-mesure.");
      return;
    }
    const data = new FormData(event.currentTarget);
    const isNew = !editing.id;
    const product: Product = {
      ...editing,
      id: editing.id || slugify(String(data.get("title"))),
      title: String(data.get("title")).trim(),
      category: String(data.get("category")) as Category,
      price: Number(data.get("price")),
      dimensions: String(data.get("dimensions")),
      materials: String(data.get("materials"))
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      image: String(data.get("image")),
      description: String(data.get("description")),
      stock: String(data.get("stock")) as StockStatus,
    };
    setSaving(true);
    try {
      await saveProduct(product, isNew);
      toast.success(isNew ? "Produit ajouté au catalogue" : "Produit mis à jour");
      setEditing(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleFeatured = async (product: Product, featured: boolean) => {
    try {
      await saveProduct({ ...product, featured }, false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const confirmDelete = async (product: Product) => {
    setDeleting(null);
    try {
      await deleteProduct(product.id);
      toast.success("Produit supprimé");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const importCatalog = async () => {
    setImporting(true);
    try {
      await importStarterCatalog();
      toast.success("Catalogue de départ importé");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto]">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un produit..."
            className="admin-field h-12 pl-11"
          />
        </div>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="admin-field h-12 cursor-pointer"
        >
          <option>Tous</option>
          {CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setEditing({ ...emptyProduct })}
          className="pill-button bg-primary text-primary-foreground"
        >
          <PackagePlus className="h-4 w-4" /> Ajouter un meuble
        </button>
      </div>
      <div className="overflow-hidden rounded-[1.25rem] border border-border bg-popover">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <p className="text-xs font-extrabold">Catalogue produits</p>
          <span className="rounded-full bg-card px-3 py-1 text-[9px] font-bold">
            {filtered.length} / {products.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="bg-card/50 text-[9px] uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Produit</th>
                <th className="px-4 py-3 font-semibold">Catégorie</th>
                <th className="px-4 py-3 font-semibold">Prix</th>
                <th className="px-4 py-3 font-semibold">Vente</th>
                <th className="px-4 py-3 font-semibold">Stock</th>
                <th className="px-4 py-3 font-semibold">Vedette</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((product) => (
                <tr key={product.id} className="border-t border-border/60 first:border-0">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.image}
                        alt=""
                        className="h-12 w-14 rounded-lg object-cover"
                      />
                      <div>
                        <p className="text-[11px] font-bold">{product.title}</p>
                        <p className="mt-1 max-w-[210px] truncate text-[9px] text-muted-foreground">
                          {product.dimensions}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-card px-2.5 py-1 text-[9px] font-bold">
                      {product.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[11px] font-extrabold">
                    {formatPrice(product.price)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {product.allowStandard && (
                        <span className="rounded-full bg-card px-2 py-0.5 text-[9px] font-bold">
                          Standard
                        </span>
                      )}
                      {product.allowCustom && (
                        <span className="rounded-full bg-sand px-2 py-0.5 text-[9px] font-bold text-espresso">
                          Sur-mesure
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[10px]">{product.stock}</td>
                  <td className="px-4 py-3">
                    <Switch
                      checked={product.featured}
                      onCheckedChange={(featured) => void toggleFeatured(product, featured)}
                      aria-label={`Mettre ${product.title} en vedette`}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(product)}
                        aria-label={`Modifier ${product.title}`}
                        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full hover:bg-card hover:text-primary"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(product)}
                        aria-label={`Supprimer ${product.title}`}
                        className="grid h-9 w-9 cursor-pointer place-items-center rounded-full hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length &&
          (products.length ? (
            <p className="p-12 text-center text-xs text-muted-foreground">
              Aucun produit ne correspond à ces critères.
            </p>
          ) : (
            <div className="flex flex-col items-center p-12 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-card text-primary">
                <PackageOpen className="h-5 w-5" />
              </span>
              <p className="mt-4 text-sm font-extrabold">
                {catalogStatus === "loading" ? "Chargement du catalogue…" : "Le catalogue est vide"}
              </p>
              {catalogStatus !== "loading" && (
                <>
                  <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
                    {catalogStatus === "error"
                      ? "Le catalogue n'a pas pu être chargé depuis Supabase. Vérifiez que db/schema.sql a bien été exécuté."
                      : "Ajoutez vos meubles un par un, ou importez les 15 pièces de départ pour commencer."}
                  </p>
                  <button
                    type="button"
                    onClick={() => void importCatalog()}
                    disabled={importing}
                    className="pill-button mt-5 border border-border disabled:opacity-60"
                  >
                    {importing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PackageOpen className="h-4 w-4" />
                    )}
                    Importer le catalogue de départ
                  </button>
                </>
              )}
            </div>
          ))}
      </div>

      <Dialog
        open={!!editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-[1.5rem] bg-background p-6 sm:p-8">
          <DialogTitle className="font-display text-4xl uppercase">
            {editing?.id ? "Modifier le meuble" : "Nouveau meuble"}
          </DialogTitle>
          <DialogDescription>
            Renseignez les informations visibles dans le catalogue.
          </DialogDescription>
          {editing && (
            <form onSubmit={(event) => void save(event)} className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="text-[10px] font-bold sm:col-span-2">
                Titre *
                <input
                  name="title"
                  required
                  defaultValue={editing.title}
                  className="admin-field mt-2"
                />
              </label>
              <label className="text-[10px] font-bold">
                Catégorie *
                <select
                  name="category"
                  defaultValue={editing.category}
                  className="admin-field mt-2"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="text-[10px] font-bold">
                Prix taille standard (DT) *
                <input
                  name="price"
                  required
                  min="0"
                  type="number"
                  defaultValue={editing.price}
                  className="admin-field mt-2"
                />
              </label>
              <label className="text-[10px] font-bold sm:col-span-2">
                Dimensions *
                <input
                  name="dimensions"
                  required
                  defaultValue={editing.dimensions}
                  placeholder="L 240 × P 45 × H 52 cm"
                  className="admin-field mt-2"
                />
              </label>
              <label className="text-[10px] font-bold sm:col-span-2">
                Matériaux (séparés par des virgules) *
                <input
                  name="materials"
                  required
                  defaultValue={editing.materials.join(", ")}
                  className="admin-field mt-2"
                />
              </label>
              <label className="text-[10px] font-bold">
                Stock
                <select name="stock" defaultValue={editing.stock} className="admin-field mt-2">
                  <option>En stock</option>
                  <option>Sur commande</option>
                  <option>Rupture</option>
                </select>
              </label>
              <label className="flex items-center justify-between rounded-xl border border-border px-4 text-[10px] font-bold">
                Mettre en vedette
                <Switch
                  checked={editing.featured}
                  onCheckedChange={(featured) => setEditing({ ...editing, featured })}
                />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 text-[10px] font-bold">
                <span>
                  Vente en taille standard
                  <span className="mt-0.5 block font-normal text-muted-foreground">
                    Prix fixe, ajout au panier
                  </span>
                </span>
                <Switch
                  checked={editing.allowStandard}
                  onCheckedChange={(allowStandard) => setEditing({ ...editing, allowStandard })}
                />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3 text-[10px] font-bold">
                <span>
                  Sur-mesure
                  <span className="mt-0.5 block font-normal text-muted-foreground">
                    Demande de devis avec dimensions
                  </span>
                </span>
                <Switch
                  checked={editing.allowCustom}
                  onCheckedChange={(allowCustom) => setEditing({ ...editing, allowCustom })}
                />
              </label>
              <label className="text-[10px] font-bold sm:col-span-2">
                URL de l'image *
                <div className="relative mt-2">
                  <ImagePlus className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                  <input
                    name="image"
                    required
                    type="url"
                    defaultValue={editing.image}
                    placeholder="https://images.unsplash.com/..."
                    className="admin-field pl-10"
                  />
                </div>
              </label>
              <label className="text-[10px] font-bold sm:col-span-2">
                Description *
                <textarea
                  name="description"
                  required
                  defaultValue={editing.description}
                  className="admin-field mt-2 min-h-24 resize-y"
                />
              </label>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="pill-button border border-border"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pill-button bg-primary text-primary-foreground disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Enregistrer
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent className="max-w-md rounded-[1.5rem] bg-background p-7">
          <DialogTitle className="text-xl">Supprimer ce meuble ?</DialogTitle>
          <DialogDescription className="mt-2 leading-6">
            {deleting?.title} sera retiré du catalogue. Cette action est définitive.
          </DialogDescription>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleting(null)}
              className="pill-button border border-border"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleting) void confirmDelete(deleting);
              }}
              className="pill-button bg-destructive text-destructive-foreground"
            >
              Supprimer
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
