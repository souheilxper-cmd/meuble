import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_PRODUCTS, productPhotos, type Product } from "@/data/products";
import {
  DEMO_ORDERS,
  DEMO_QUOTES,
  type CheckoutInput,
  type Order,
  type OrderPatch,
  type QuoteInput,
  type QuotePatch,
  type QuoteRequest,
  withStatusPatch,
} from "@/data/orders";
import { DEFAULT_HOME_SETTINGS, homeSettingsFrom, type HomeSettings } from "@/data/site-settings";
import * as api from "@/lib/api";
import { localId, readStorage, writeStorage } from "@/lib/browser-storage";
import { isSitePhoto, prepareProductImage } from "@/lib/images";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAccount } from "@/store/account";

/**
 * Couche d'état partagée par la boutique et l'administration.
 *
 * - Mode « supabase » (VITE_SUPABASE_URL + clé publique définies) : catalogue,
 *   commandes et devis sont lus/écrits dans Supabase.
 * - Mode « local » (sans configuration) : tout reste dans le navigateur avec
 *   des données de démonstration, comme avant la connexion de la base.
 *
 * Le panier et les favoris restent toujours dans le navigateur du visiteur.
 * Une commande ou un devis envoyé par un client connecté est rattaché à son
 * compte (voir AccountProvider) et apparaît dans son espace « Mon compte ».
 */

export type DataMode = "supabase" | "local";
export type LoadStatus = "idle" | "loading" | "ready" | "error";
export type CartLine = { productId: string; quantity: number };
/** Tiroir du panier : fermé, sur la liste, ou directement sur le formulaire de commande. */
export type CartPanel = "closed" | "cart" | "checkout";

type ShopContextValue = {
  mode: DataMode;
  products: Product[];
  catalogStatus: LoadStatus;
  reloadCatalog: () => Promise<void>;
  cart: CartLine[];
  favorites: string[];
  cartCount: number;
  cartPanel: CartPanel;
  setCartPanel: (panel: CartPanel) => void;
  /** « Commander » : met le produit au panier et ouvre directement le formulaire. */
  buyNow: (productId: string) => void;
  homeSettings: HomeSettings;
  saveHomeSettings: (settings: HomeSettings) => Promise<void>;
  orders: Order[];
  quotes: QuoteRequest[];
  adminStatus: LoadStatus;
  adminError: string | null;
  addToCart: (productId: string, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  toggleFavorite: (productId: string) => void;
  saveProduct: (product: Product, isNew: boolean) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  importStarterCatalog: () => Promise<void>;
  /** Envoie une photo dans Supabase Storage et renvoie son lien public (Supabase uniquement). */
  uploadProductImage: (file: Blob, name: string) => Promise<string>;
  /**
   * Copie dans Supabase Storage les photos encore servies par le site (/produits/…),
   * principales et galeries, et met les produits à jour. Renvoie le nombre de photos envoyées.
   */
  transferSitePhotos: (onProgress?: (done: number, total: number) => void) => Promise<number>;
  placeOrder: (input: CheckoutInput) => Promise<string>;
  submitQuote: (input: QuoteInput) => Promise<string>;
  /** silent : actualisation de fond, sans indicateur de chargement ni message d'erreur. */
  refreshAdminData: (options?: { silent?: boolean }) => Promise<void>;
  clearAdminData: () => void;
  updateOrder: (orderId: string, patch: OrderPatch) => Promise<void>;
  updateQuote: (quoteId: string, patch: QuotePatch) => Promise<void>;
  resetDemo: () => void;
  /** Commandes et devis du client connecté (sans les notes internes de l'atelier). */
  loadMyHistory: () => Promise<{ orders: Order[]; quotes: QuoteRequest[] }>;
};

const ShopContext = createContext<ShopContextValue | null>(null);

const BASKET_KEY = "maison-nur-basket-v2";
// v3 : catalogue à 45 réalisations et galeries de photos.
const DEMO_DATA_KEY = "maison-nur-demo-v3";

type Basket = { cart: CartLine[]; favorites: string[] };
type DemoData = {
  products: Product[];
  orders: Order[];
  quotes: QuoteRequest[];
  homeSettings: HomeSettings;
};

/** Produit enregistré par une version précédente du site (sans galerie). */
const withGallery = (product: Product): Product => ({
  ...product,
  gallery: Array.isArray(product.gallery) ? product.gallery : [],
});

/** Nouvelle tentative de chargement du catalogue : 3 s, 6 s, 12 s… jusqu'à 60 s. */
const retryDelay = (attempt: number) => Math.min(60_000, 3_000 * 2 ** attempt);
/** Au retour sur l'onglet, catalogue rafraîchi s'il date de plus d'une minute. */
const CATALOG_MAX_AGE = 60_000;

/** Référence locale du type CMD-2026-01007 (mode démo uniquement). */
function nextLocalReference(prefix: "CMD" | "DEV", existing: { reference: string }[]) {
  const year = new Date().getFullYear();
  const highest = existing.reduce((max, item) => {
    const number = Number(item.reference.split("-").at(-1));
    return Number.isFinite(number) ? Math.max(max, number) : max;
  }, 1000);
  return `${prefix}-${year}-${String(highest + 1).padStart(5, "0")}`;
}

export function ShopProvider({
  children,
  initialProducts,
  initialSettings,
}: {
  children: ReactNode;
  /** Catalogue chargé côté serveur (SSR) ; null si indisponible. */
  initialProducts?: Product[] | null;
  /** Réglages d'affichage chargés côté serveur ; null si indisponibles. */
  initialSettings?: HomeSettings | null;
}) {
  const mode: DataMode = isSupabaseConfigured ? "supabase" : "local";
  const accountId = useAccount().account?.id ?? null;
  const serverCatalog = mode === "supabase" ? (initialProducts ?? null) : null;

  const [products, setProducts] = useState<Product[]>(
    mode === "local" ? INITIAL_PRODUCTS : (serverCatalog ?? []),
  );
  const [catalogStatus, setCatalogStatus] = useState<LoadStatus>(
    mode === "local" || serverCatalog ? "ready" : "loading",
  );
  const [cart, setCart] = useState<CartLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>(mode === "local" ? DEMO_ORDERS : []);
  const [quotes, setQuotes] = useState<QuoteRequest[]>(mode === "local" ? DEMO_QUOTES : []);
  const [adminStatus, setAdminStatus] = useState<LoadStatus>(mode === "local" ? "ready" : "idle");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [cartPanel, setCartPanel] = useState<CartPanel>("closed");
  const [homeSettings, setHomeSettings] = useState<HomeSettings>(
    (mode === "supabase" ? initialSettings : null) ?? DEFAULT_HOME_SETTINGS,
  );
  const [hydrated, setHydrated] = useState(false);

  // Accès synchrone à l'état courant pour les mises à jour optimistes.
  const productsRef = useRef(products);
  productsRef.current = products;
  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const quotesRef = useRef(quotes);
  quotesRef.current = quotes;
  const catalogLoadedAt = useRef(serverCatalog ? Date.now() : 0);
  const catalogAttempts = useRef(0);

  // Chargement depuis le navigateur après l'hydratation (jamais côté serveur).
  useEffect(() => {
    const basket = readStorage<Basket>(BASKET_KEY);
    if (Array.isArray(basket?.cart)) setCart(basket.cart);
    if (Array.isArray(basket?.favorites)) setFavorites(basket.favorites);
    if (mode === "local") {
      const demo = readStorage<DemoData>(DEMO_DATA_KEY);
      if (Array.isArray(demo?.products)) setProducts(demo.products.map(withGallery));
      if (Array.isArray(demo?.orders)) setOrders(demo.orders);
      if (Array.isArray(demo?.quotes)) setQuotes(demo.quotes);
      if (demo?.homeSettings) setHomeSettings(homeSettingsFrom(demo.homeSettings));
    }
    setHydrated(true);
  }, [mode]);

  useEffect(() => {
    if (hydrated) writeStorage(BASKET_KEY, { cart, favorites } satisfies Basket);
  }, [hydrated, cart, favorites]);

  useEffect(() => {
    if (hydrated && mode === "local") {
      writeStorage(DEMO_DATA_KEY, {
        products,
        orders,
        quotes,
        homeSettings,
      } satisfies DemoData);
    }
  }, [hydrated, mode, products, orders, quotes, homeSettings]);

  /** silent : rafraîchit en arrière-plan sans afficher de chargement ni d'erreur. */
  const loadCatalog = useCallback(async (silent = false) => {
    if (!silent) setCatalogStatus("loading");
    try {
      setProducts(await api.fetchProducts());
      setCatalogStatus("ready");
      catalogLoadedAt.current = Date.now();
      catalogAttempts.current = 0;
    } catch (error) {
      console.error("Chargement du catalogue impossible", error);
      if (!silent) setCatalogStatus("error");
    }
  }, []);
  const reloadCatalog = useCallback(() => loadCatalog(false), [loadCatalog]);

  // Catalogue ou réglages non reçus du serveur : on les charge depuis le navigateur.
  useEffect(() => {
    if (mode !== "supabase") return;
    if (!serverCatalog) void loadCatalog();
    if (!initialSettings) {
      api
        .fetchHomeSettings()
        .then(setHomeSettings)
        .catch((error: unknown) => console.error("Réglages d'affichage indisponibles", error));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois au montage
  }, []);

  // Catalogue en erreur (réseau, base pas encore prête) : nouvelles tentatives
  // automatiques, et dès que l'onglet revient au premier plan ou que le réseau revient.
  useEffect(() => {
    if (mode !== "supabase" || catalogStatus !== "error") return;
    const retry = () => {
      catalogAttempts.current += 1;
      void loadCatalog();
    };
    const timer = window.setTimeout(retry, retryDelay(catalogAttempts.current));
    window.addEventListener("focus", retry);
    window.addEventListener("online", retry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", retry);
      window.removeEventListener("online", retry);
    };
  }, [mode, catalogStatus, loadCatalog]);

  // Catalogue chargé : rafraîchi discrètement au retour sur l'onglet (prix, stock,
  // nouveaux produits ajoutés dans l'admin).
  useEffect(() => {
    if (mode !== "supabase" || catalogStatus !== "ready") return;
    const refresh = () => {
      if (Date.now() - catalogLoadedAt.current > CATALOG_MAX_AGE) void loadCatalog(true);
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [mode, catalogStatus, loadCatalog]);

  // ---------------------------------------------------------------- Panier
  const addToCart = useCallback((productId: string, quantity = 1) => {
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId);
      return existing
        ? current.map((line) =>
            line.productId === productId
              ? { ...line, quantity: Math.min(20, line.quantity + quantity) }
              : line,
          )
        : [...current, { productId, quantity: Math.min(20, quantity) }];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setCart((current) =>
      quantity <= 0
        ? current.filter((line) => line.productId !== productId)
        : current.map((line) =>
            line.productId === productId ? { ...line, quantity: Math.min(20, quantity) } : line,
          ),
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((current) => current.filter((line) => line.productId !== productId));
  }, []);

  const buyNow = useCallback((productId: string) => {
    setCart((current) =>
      current.some((line) => line.productId === productId)
        ? current
        : [...current, { productId, quantity: 1 }],
    );
    setCartPanel("checkout");
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }, []);

  /** Lignes valides : produit encore au catalogue et vendu en taille standard. */
  const validCart = useMemo(
    () =>
      cart.filter((line) =>
        products.some(
          (product) =>
            product.id === line.productId && product.allowStandard && product.stock !== "Rupture",
        ),
      ),
    [cart, products],
  );

  // ------------------------------------------------------------- Catalogue
  const saveProduct = useCallback(
    async (product: Product, isNew: boolean) => {
      if (isNew) {
        const saved = mode === "supabase" ? await api.createProduct(product) : product;
        setProducts((current) => [saved, ...current]);
        return;
      }
      const previous = productsRef.current;
      setProducts((current) => current.map((item) => (item.id === product.id ? product : item)));
      if (mode === "local") return;
      try {
        const saved = await api.updateProduct(product);
        setProducts((current) => current.map((item) => (item.id === saved.id ? saved : item)));
      } catch (error) {
        setProducts(previous);
        throw error;
      }
    },
    [mode],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      const previous = productsRef.current;
      setProducts((current) => current.filter((item) => item.id !== productId));
      setCart((current) => current.filter((line) => line.productId !== productId));
      setFavorites((current) => current.filter((id) => id !== productId));
      if (mode === "local") return;
      try {
        await api.deleteProduct(productId);
      } catch (error) {
        setProducts(previous);
        throw error;
      }
    },
    [mode],
  );

  const importStarterCatalog = useCallback(async () => {
    if (mode === "local") {
      setProducts(INITIAL_PRODUCTS);
      return;
    }
    await api.importProducts(INITIAL_PRODUCTS);
    setProducts(await api.fetchProducts());
    setCatalogStatus("ready");
  }, [mode]);

  const uploadProductImage = useCallback(
    async (file: Blob, name: string) => {
      if (mode !== "supabase") {
        throw new Error(
          "L'envoi de photos fonctionne avec Supabase. En mode démo, collez le lien d'une image.",
        );
      }
      return api.uploadProductImage(await prepareProductImage(file), name);
    },
    [mode],
  );

  const transferSitePhotos = useCallback(
    async (onProgress?: (done: number, total: number) => void) => {
      const pending = productsRef.current.filter((product) =>
        productPhotos(product).some(isSitePhoto),
      );
      const total = pending.reduce(
        (sum, product) => sum + productPhotos(product).filter(isSitePhoto).length,
        0,
      );
      let done = 0;
      const send = async (url: string, name: string) => {
        if (!isSitePhoto(url)) return url;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Photo introuvable sur le site : ${url}`);
        const uploaded = await uploadProductImage(await response.blob(), name);
        done += 1;
        onProgress?.(done, total);
        return uploaded;
      };
      for (const product of pending) {
        const image = await send(product.image, product.id);
        const gallery: string[] = [];
        for (const url of product.gallery) gallery.push(await send(url, product.id));
        await saveProduct({ ...product, image, gallery }, false);
      }
      return done;
    },
    [saveProduct, uploadProductImage],
  );

  // ------------------------------------------------- Commandes et devis
  const placeOrder = useCallback(
    async (input: CheckoutInput) => {
      if (!validCart.length) throw new Error("Votre panier est vide.");
      let reference: string;
      if (mode === "supabase") {
        reference = await api.placeOrder(input, validCart);
      } else {
        const items = validCart.flatMap((line) => {
          const product = products.find((item) => item.id === line.productId);
          return product
            ? [
                {
                  productId: product.id,
                  title: product.title,
                  quantity: line.quantity,
                  price: product.price,
                },
              ]
            : [];
        });
        reference = nextLocalReference("CMD", ordersRef.current);
        const order: Order = {
          id: localId(),
          reference,
          customer: input.customer,
          items,
          total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
          status: "En attente",
          notes: input.notes,
          adminNotes: null,
          createdAt: new Date().toISOString(),
          accountId,
        };
        setOrders((current) => [order, ...current]);
      }
      setCart([]);
      return reference;
    },
    [mode, products, validCart, accountId],
  );

  const submitQuote = useCallback(
    async (input: QuoteInput) => {
      if (mode === "supabase") return api.submitQuote(input);
      const product = input.productId
        ? products.find((item) => item.id === input.productId)
        : undefined;
      const now = new Date().toISOString();
      const reference = nextLocalReference("DEV", quotesRef.current);
      const quote: QuoteRequest = {
        id: localId(),
        reference,
        source: input.source,
        productId: product?.id ?? null,
        productTitle: product?.title ?? null,
        productCategory: product?.category ?? input.productCategory,
        widthCm: input.widthCm,
        heightCm: input.heightCm,
        depthCm: input.depthCm,
        material: input.material,
        budget: input.budget,
        notes: input.notes,
        customer: input.customer,
        quotedPrice: null,
        adminNotes: null,
        status: "En attente",
        createdAt: now,
        updatedAt: now,
        accountId,
      };
      setQuotes((current) => [quote, ...current]);
      return reference;
    },
    [mode, products, accountId],
  );

  // --------------------------------------------------------- Espace client
  const loadMyHistory = useCallback(async () => {
    if (!accountId) return { orders: [], quotes: [] };
    if (mode === "supabase") {
      const [myOrders, myQuotes] = await Promise.all([api.fetchMyOrders(), api.fetchMyQuotes()]);
      return { orders: myOrders, quotes: myQuotes };
    }
    return {
      orders: ordersRef.current
        .filter((order) => order.accountId === accountId)
        .map((order) => ({ ...order, adminNotes: null })),
      quotes: quotesRef.current
        .filter((quote) => quote.accountId === accountId)
        .map((quote) => ({ ...quote, adminNotes: null })),
    };
  }, [mode, accountId]);

  // ------------------------------------------------------- Administration
  const refreshAdminData = useCallback(
    async (options?: { silent?: boolean }) => {
      if (mode === "local") return;
      const silent = options?.silent ?? false;
      if (!silent) {
        setAdminStatus("loading");
        setAdminError(null);
      }
      try {
        const [nextOrders, nextQuotes] = await Promise.all([api.fetchOrders(), api.fetchQuotes()]);
        setOrders(nextOrders);
        setQuotes(nextQuotes);
        setAdminError(null);
        setAdminStatus("ready");
      } catch (error) {
        // En fond, on garde les données affichées ; l'erreur sortira au prochain clic.
        if (silent) return;
        setAdminError(error instanceof Error ? error.message : "Chargement impossible.");
        setAdminStatus("error");
      }
    },
    [mode],
  );

  const clearAdminData = useCallback(() => {
    if (mode === "local") return;
    setOrders([]);
    setQuotes([]);
    setAdminStatus("idle");
  }, [mode]);

  const updateOrder = useCallback(
    async (orderId: string, patch: OrderPatch) => {
      const previous = ordersRef.current;
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? withStatusPatch(order, { ...patch, updatedAt: new Date().toISOString() })
            : order,
        ),
      );
      if (mode === "local") return;
      try {
        const saved = await api.updateOrder(orderId, patch);
        setOrders((current) => current.map((order) => (order.id === saved.id ? saved : order)));
      } catch (error) {
        setOrders(previous);
        throw error;
      }
    },
    [mode],
  );

  const updateQuote = useCallback(
    async (quoteId: string, patch: QuotePatch) => {
      const previous = quotesRef.current;
      const updatedAt = new Date().toISOString();
      setQuotes((current) =>
        current.map((quote) =>
          quote.id === quoteId ? withStatusPatch(quote, { ...patch, updatedAt }) : quote,
        ),
      );
      if (mode === "local") return;
      try {
        const saved = await api.updateQuote(quoteId, patch);
        setQuotes((current) => current.map((quote) => (quote.id === saved.id ? saved : quote)));
      } catch (error) {
        setQuotes(previous);
        throw error;
      }
    },
    [mode],
  );

  // ------------------------------------------------- Réglages d'affichage
  const saveHomeSettings = useCallback(
    async (settings: HomeSettings) => {
      if (mode === "local") {
        setHomeSettings(settings);
        return;
      }
      setHomeSettings(await api.saveHomeSettings(settings));
    },
    [mode],
  );

  const resetDemo = useCallback(() => {
    if (mode !== "local") return;
    setHomeSettings(DEFAULT_HOME_SETTINGS);
    setProducts(INITIAL_PRODUCTS);
    setOrders(DEMO_ORDERS);
    setQuotes(DEMO_QUOTES);
    setCart([]);
    setFavorites([]);
  }, [mode]);

  const value = useMemo<ShopContextValue>(
    () => ({
      mode,
      products,
      catalogStatus,
      reloadCatalog,
      cart: validCart,
      favorites,
      cartCount: validCart.reduce((sum, line) => sum + line.quantity, 0),
      cartPanel,
      setCartPanel,
      buyNow,
      homeSettings,
      saveHomeSettings,
      orders,
      quotes,
      adminStatus,
      adminError,
      addToCart,
      updateQuantity,
      removeFromCart,
      toggleFavorite,
      saveProduct,
      deleteProduct,
      importStarterCatalog,
      uploadProductImage,
      transferSitePhotos,
      placeOrder,
      submitQuote,
      refreshAdminData,
      clearAdminData,
      updateOrder,
      updateQuote,
      resetDemo,
      loadMyHistory,
    }),
    [
      mode,
      products,
      catalogStatus,
      reloadCatalog,
      validCart,
      favorites,
      cartPanel,
      buyNow,
      homeSettings,
      saveHomeSettings,
      orders,
      quotes,
      adminStatus,
      adminError,
      addToCart,
      updateQuantity,
      removeFromCart,
      toggleFavorite,
      saveProduct,
      deleteProduct,
      importStarterCatalog,
      uploadProductImage,
      transferSitePhotos,
      placeOrder,
      submitQuote,
      refreshAdminData,
      clearAdminData,
      updateOrder,
      updateQuote,
      resetDemo,
      loadMyHistory,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used within ShopProvider");
  return context;
}
