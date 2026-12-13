import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, LayoutDashboard, Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { Logo } from "./logo";
import { CartDrawer } from "./cart-drawer";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { priceLabel } from "@/data/products";
import { useShowAdminLink } from "@/lib/admin-auth";
import { useAccount } from "@/store/account";
import { useShop } from "@/store/shop";

const navigation = [
  { label: "Accueil", to: "/" },
  { label: "Catalogue", to: "/catalogue" },
  { label: "Collections", to: "/collections" },
  { label: "À propos", to: "/a-propos" },
  { label: "Contact", to: "/contact" },
] as const;

export function Header() {
  const { cartCount, favorites, products, setCartPanel, homeSettings } = useShop();
  const { account } = useAccount();
  const showAdminLink = useShowAdminLink();
  const accountInitial = (account?.profile.name.trim() || account?.email || "")
    .charAt(0)
    .toUpperCase();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const normalized = query.toLowerCase().trim();
    if (!normalized) return products.slice(0, 5);
    return products
      .filter((product) =>
        `${product.title} ${product.category} ${product.materials.join(" ")}`
          .toLowerCase()
          .includes(normalized),
      )
      .slice(0, 6);
  }, [products, query]);
  const favoriteProducts = products.filter((product) => favorites.includes(product.id));

  const openProduct = (title: string) => {
    setSearchOpen(false);
    setFavoritesOpen(false);
    setQuery("");
    navigate({ to: "/catalogue", search: { category: undefined, q: title } });
  };

  return (
    <>
      {homeSettings.announcement && (
        <div className="bg-espresso px-4 py-2 text-center text-[9px] font-semibold uppercase tracking-[0.16em] text-espresso-foreground">
          {homeSettings.announcement}
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur-xl">
        <div className="section-shell flex h-[74px] items-center justify-between gap-5">
          <Logo />
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigation principale">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                activeProps={{ className: "text-primary after:w-full" }}
                className="relative text-[11px] font-bold text-foreground/75 transition-colors after:absolute after:-bottom-2 after:left-0 after:h-px after:w-0 after:bg-primary after:transition-all hover:text-primary hover:after:w-full"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              aria-label="Rechercher"
              onClick={() => setSearchOpen(true)}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-card"
            >
              <Search className="h-[17px] w-[17px]" />
            </button>
            {showAdminLink && (
              <Link
                to="/admin"
                aria-label="Ouvrir le dashboard"
                title="Dashboard"
                className="hidden h-10 w-10 place-items-center rounded-full transition-colors hover:bg-card sm:grid"
              >
                <LayoutDashboard className="h-[17px] w-[17px]" />
              </Link>
            )}
            <Link
              to="/compte"
              search={{ mode: undefined }}
              aria-label={account ? `Mon compte (${account.email})` : "Mon compte : se connecter"}
              className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-card"
            >
              {account ? (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-[11px] font-extrabold text-primary-foreground">
                  {accountInitial || <UserRound className="h-3.5 w-3.5" />}
                </span>
              ) : (
                <UserRound className="h-[17px] w-[17px]" />
              )}
            </Link>
            <button
              type="button"
              aria-label={`Favoris, ${favorites.length} articles`}
              onClick={() => setFavoritesOpen(true)}
              className="relative hidden h-10 w-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-card sm:grid"
            >
              <Heart className="h-[17px] w-[17px]" />
              {favorites.length > 0 && (
                <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
            <button
              type="button"
              aria-label={`Panier, ${cartCount} articles`}
              onClick={() => setCartPanel("cart")}
              className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-card"
            >
              <ShoppingBag className="h-[17px] w-[17px]" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-primary px-1 text-[8px] font-bold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              aria-label="Ouvrir le menu"
              onClick={() => setMenuOpen(true)}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-full hover:bg-card lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="top-[12%] max-h-[78vh] w-[calc(100%-2rem)] max-w-2xl translate-y-0 overflow-y-auto rounded-[1.5rem] bg-background p-5 sm:p-7">
          <DialogTitle className="font-display text-4xl uppercase">Que cherchez-vous ?</DialogTitle>
          <DialogDescription className="sr-only">
            Recherchez un meuble par nom, catégorie ou matériau.
          </DialogDescription>
          <div className="relative mt-2">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cuisine, chêne, dressing..."
              className="h-12 rounded-full bg-card pl-11 pr-5"
            />
          </div>
          <div className="mt-3 space-y-2">
            <p className="px-2 py-2 text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              {query
                ? `${results.length} résultat${results.length > 1 ? "s" : ""}`
                : "Suggestions de l'atelier"}
            </p>
            {results.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => openProduct(product.title)}
                className="grid w-full cursor-pointer grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl p-2 text-left transition-colors hover:bg-card"
              >
                <img src={product.image} alt="" className="h-16 w-16 rounded-xl object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold">{product.title}</span>
                  <span className="mt-1 block text-[10px] text-muted-foreground">
                    {product.category}
                  </span>
                </span>
                <span className="text-[11px] font-extrabold">{priceLabel(product)}</span>
              </button>
            ))}
            {!results.length && (
              <p className="rounded-2xl bg-card p-8 text-center text-xs text-muted-foreground">
                Aucun meuble ne correspond à cette recherche.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Sheet open={favoritesOpen} onOpenChange={setFavoritesOpen}>
        <SheetContent className="bg-background p-0 sm:max-w-md">
          <SheetHeader className="border-b border-border p-6 text-left">
            <SheetTitle className="font-display text-4xl uppercase">Mes favoris</SheetTitle>
            <SheetDescription>Votre sélection de pièces préférées</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-5">
            {favoriteProducts.length ? (
              favoriteProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => openProduct(product.title)}
                  className="mb-3 grid w-full cursor-pointer grid-cols-[80px_minmax(0,1fr)] gap-4 rounded-2xl bg-card p-3 text-left"
                >
                  <img src={product.image} alt="" className="h-20 w-20 rounded-xl object-cover" />
                  <span className="self-center">
                    <span className="block text-sm font-bold">{product.title}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {product.category}
                    </span>
                    <span className="mt-2 block text-xs font-extrabold text-primary">
                      {priceLabel(product)}
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Heart className="h-8 w-8 text-muted-foreground" />
                <p className="mt-4 text-sm font-bold">Aucun favori pour le moment</p>
                <p className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground">
                  Touchez le cœur sur une pièce pour la retrouver ici.
                </p>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent className="bg-background p-6">
          <SheetHeader>
            <SheetTitle>
              <Logo />
            </SheetTitle>
            <SheetDescription className="sr-only">Menu de navigation</SheetDescription>
          </SheetHeader>
          <nav className="mt-10 flex flex-col" aria-label="Navigation mobile">
            {navigation.map((item, index) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between border-b border-border py-5 font-display text-4xl font-bold uppercase"
              >
                <span>{item.label}</span>
                <span className="font-sans text-[10px] text-muted-foreground">0{index + 1}</span>
              </Link>
            ))}
          </nav>
          <div className="mt-8 grid grid-cols-2 gap-3">
            <Link
              to="/compte"
              search={{ mode: undefined }}
              onClick={() => setMenuOpen(false)}
              className="pill-button col-span-2 bg-espresso text-xs text-espresso-foreground"
            >
              <UserRound className="h-4 w-4" />{" "}
              {account ? "Mon compte" : "Se connecter / Créer un compte"}
            </Link>
            {showAdminLink && (
              <Link to="/admin" className="pill-button border border-border text-xs">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setFavoritesOpen(true);
              }}
              className="pill-button border border-border text-xs"
            >
              <Heart className="h-4 w-4" /> Favoris ({favorites.length})
            </button>
          </div>
        </SheetContent>
      </Sheet>
      <CartDrawer />
    </>
  );
}
