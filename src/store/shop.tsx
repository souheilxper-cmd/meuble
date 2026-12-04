import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_PRODUCTS, type Product } from "@/data/products";

export type CartLine = { productId: string; quantity: number };
export type OrderStatus = "En attente" | "En fabrication" | "Livré" | "Annulé";
export type Customer = { name: string; email: string; phone: string; address?: string };
export type OrderItem = { productId: string; title: string; quantity: number; price: number };
export type Order = {
  id: string;
  customer: Customer;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
  type: "Commande" | "Devis";
  notes?: string;
};

export const INITIAL_ORDERS: Order[] = [
  {
    id: "CMD-1048",
    customer: {
      name: "Ines Ben Salah",
      email: "ines@example.tn",
      phone: "+216 22 418 630",
      address: "La Marsa",
    },
    items: [{ productId: "cuisine-neroli", title: "Cuisine Néroli", quantity: 1, price: 12800 }],
    total: 12800,
    status: "En fabrication",
    createdAt: "2026-11-28",
    type: "Commande",
  },
  {
    id: "CMD-1047",
    customer: {
      name: "Ahmed Trabelsi",
      email: "ahmed@example.tn",
      phone: "+216 98 304 552",
      address: "Ennasr",
    },
    items: [{ productId: "chambre-alba", title: "Chambre Alba", quantity: 1, price: 5200 }],
    total: 5200,
    status: "Livré",
    createdAt: "2026-11-22",
    type: "Commande",
  },
  {
    id: "CMD-1046",
    customer: {
      name: "Syrine Gharbi",
      email: "syrine@example.tn",
      phone: "+216 55 714 820",
      address: "Gammarth",
    },
    items: [{ productId: "dressing-arc", title: "Dressing Arc", quantity: 1, price: 9800 }],
    total: 9800,
    status: "En attente",
    createdAt: "2026-12-02",
    type: "Devis",
    notes: "Adapter la hauteur à 295 cm et prévoir une teinte noyer clair.",
  },
  {
    id: "CMD-1045",
    customer: {
      name: "Mehdi Ayari",
      email: "mehdi@example.tn",
      phone: "+216 29 176 308",
      address: "Ariana",
    },
    items: [{ productId: "tv-onde", title: "Meuble TV Onde", quantity: 1, price: 2390 }],
    total: 2390,
    status: "Livré",
    createdAt: "2026-10-18",
    type: "Commande",
  },
  {
    id: "CMD-1044",
    customer: {
      name: "Nadia Khelifi",
      email: "nadia@example.tn",
      phone: "+216 24 803 419",
      address: "Nabeul",
    },
    items: [{ productId: "porte-atlas", title: "Porte Atlas", quantity: 1, price: 3900 }],
    total: 3900,
    status: "En fabrication",
    createdAt: "2026-11-08",
    type: "Commande",
  },
  {
    id: "CMD-1043",
    customer: {
      name: "Walid Mansour",
      email: "walid@example.tn",
      phone: "+216 52 210 678",
      address: "Sousse",
    },
    items: [{ productId: "cuisine-ligne", title: "Cuisine Ligne 04", quantity: 1, price: 8900 }],
    total: 8900,
    status: "Livré",
    createdAt: "2026-09-16",
    type: "Commande",
  },
];

type ShopContextValue = {
  products: Product[];
  cart: CartLine[];
  favorites: string[];
  orders: Order[];
  cartCount: number;
  addToCart: (productId: string, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  toggleFavorite: (productId: string) => void;
  addProduct: (product: Product) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  createOrder: (customer: Customer) => Order | undefined;
  createQuote: (product: Product, customer: Customer, notes: string) => Order;
  createInquiry: (customer: Customer, notes: string) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  resetDemo: () => void;
};

const ShopContext = createContext<ShopContextValue | null>(null);
const STORAGE_KEY = "maison-nur-store-v1";

type StoredState = { products: Product[]; cart: CartLine[]; favorites: string[]; orders: Order[] };
const defaultState: StoredState = {
  products: INITIAL_PRODUCTS,
  cart: [],
  favorites: [],
  orders: INITIAL_ORDERS,
};

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(defaultState);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setState({ ...defaultState, ...(JSON.parse(saved) as Partial<StoredState>) });
    } catch {
      // The shop remains usable when browser storage is unavailable.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (loaded) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [loaded, state]);

  const addToCart = useCallback((productId: string, quantity = 1) => {
    setState((current) => {
      const existing = current.cart.find((line) => line.productId === productId);
      return {
        ...current,
        cart: existing
          ? current.cart.map((line) =>
              line.productId === productId ? { ...line, quantity: line.quantity + quantity } : line,
            )
          : [...current.cart, { productId, quantity }],
      };
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setState((current) => ({
      ...current,
      cart:
        quantity <= 0
          ? current.cart.filter((line) => line.productId !== productId)
          : current.cart.map((line) =>
              line.productId === productId ? { ...line, quantity } : line,
            ),
    }));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setState((current) => ({
      ...current,
      cart: current.cart.filter((line) => line.productId !== productId),
    }));
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setState((current) => ({
      ...current,
      favorites: current.favorites.includes(productId)
        ? current.favorites.filter((id) => id !== productId)
        : [...current.favorites, productId],
    }));
  }, []);

  const addProduct = useCallback((product: Product) => {
    setState((current) => ({ ...current, products: [product, ...current.products] }));
  }, []);
  const updateProduct = useCallback((product: Product) => {
    setState((current) => ({
      ...current,
      products: current.products.map((item) => (item.id === product.id ? product : item)),
    }));
  }, []);
  const deleteProduct = useCallback((productId: string) => {
    setState((current) => ({
      ...current,
      products: current.products.filter((item) => item.id !== productId),
      cart: current.cart.filter((line) => line.productId !== productId),
      favorites: current.favorites.filter((id) => id !== productId),
    }));
  }, []);

  const createOrder = useCallback(
    (customer: Customer) => {
      if (!state.cart.length) return undefined;
      const items = state.cart.flatMap((line) => {
        const product = state.products.find((item) => item.id === line.productId);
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
      const order: Order = {
        id: `CMD-${Date.now().toString().slice(-6)}`,
        customer,
        items,
        total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
        status: "En attente",
        createdAt: new Date().toISOString().slice(0, 10),
        type: "Commande",
      };
      setState((current) => ({ ...current, orders: [order, ...current.orders], cart: [] }));
      return order;
    },
    [state.cart, state.products],
  );

  const createQuote = useCallback((product: Product, customer: Customer, notes: string) => {
    const quote: Order = {
      id: `DEV-${Date.now().toString().slice(-6)}`,
      customer,
      items: [{ productId: product.id, title: product.title, quantity: 1, price: product.price }],
      total: product.price,
      status: "En attente",
      createdAt: new Date().toISOString().slice(0, 10),
      type: "Devis",
      notes,
    };
    setState((current) => ({ ...current, orders: [quote, ...current.orders] }));
    return quote;
  }, []);

  const createInquiry = useCallback((customer: Customer, notes: string) => {
    const inquiry: Order = {
      id: `DEV-${Date.now().toString().slice(-6)}`,
      customer,
      items: [],
      total: 0,
      status: "En attente",
      createdAt: new Date().toISOString().slice(0, 10),
      type: "Devis",
      notes,
    };
    setState((current) => ({ ...current, orders: [inquiry, ...current.orders] }));
    return inquiry;
  }, []);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setState((current) => ({
      ...current,
      orders: current.orders.map((order) => (order.id === orderId ? { ...order, status } : order)),
    }));
  }, []);

  const resetDemo = useCallback(() => setState(defaultState), []);

  const value = useMemo<ShopContextValue>(
    () => ({
      ...state,
      cartCount: state.cart.reduce((sum, line) => sum + line.quantity, 0),
      addToCart,
      updateQuantity,
      removeFromCart,
      toggleFavorite,
      addProduct,
      updateProduct,
      deleteProduct,
      createOrder,
      createQuote,
      createInquiry,
      updateOrderStatus,
      resetDemo,
    }),
    [
      state,
      addToCart,
      updateQuantity,
      removeFromCart,
      toggleFavorite,
      addProduct,
      updateProduct,
      deleteProduct,
      createOrder,
      createQuote,
      createInquiry,
      updateOrderStatus,
      resetDemo,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used within ShopProvider");
  return context;
}
