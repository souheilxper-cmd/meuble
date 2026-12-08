/**
 * Accès aux données Supabase (tables de db/schema.sql) et conversion
 * entre les lignes SQL (snake_case) et les types de l'application.
 */
import type { PostgrestError } from "@supabase/supabase-js";
import {
  CATEGORIES,
  STOCK_STATUSES,
  type Category,
  type Product,
  type StockStatus,
} from "@/data/products";
import {
  ORDER_STATUSES,
  QUOTE_STATUSES,
  type CheckoutInput,
  type Order,
  type OrderPatch,
  type OrderStatus,
  type QuoteInput,
  type QuotePatch,
  type QuoteRequest,
  type QuoteStatus,
} from "@/data/orders";
import { homeSettingsFrom, type HomeSettings } from "@/data/site-settings";
import {
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_TYPES,
  PRODUCT_IMAGES_BUCKET,
  productImagePath,
  storageErrorMessage,
} from "@/lib/images";
import { supabase } from "@/lib/supabase";

// ---------------------------------------------------------------------------
// Lignes SQL
// ---------------------------------------------------------------------------

export type ProductRow = {
  id: string;
  title: string;
  category: string;
  price: number | string;
  dimensions: string;
  materials: string[] | null;
  image_url: string;
  /** Absente tant que la dernière version de db/schema.sql n'a pas été exécutée. */
  gallery?: string[] | null;
  description: string;
  stock: string;
  featured: boolean;
  badge: string | null;
  allow_standard: boolean;
  allow_custom: boolean;
};

export type OrderRow = {
  id: string;
  reference: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  customer_city: string | null;
  customer_address: string | null;
  items: { product_id: string; title: string; quantity: number; unit_price: number | string }[];
  total: number | string;
  status: string;
  notes: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at?: string;
  delivered_at?: string | null;
  user_id?: string | null;
};

export type QuoteRow = {
  id: string;
  reference: string;
  source: string;
  product_id: string | null;
  product_title: string | null;
  product_category: string | null;
  width_cm: number | string | null;
  height_cm: number | string | null;
  depth_cm: number | string | null;
  material: string | null;
  budget: string | null;
  notes: string;
  customer_name: string;
  customer_phone: string;
  customer_city: string | null;
  customer_email: string | null;
  quoted_price: number | string | null;
  admin_notes: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  delivered_at?: string | null;
  user_id?: string | null;
};

const pick = <T extends string>(allowed: readonly T[], value: string, fallback: T): T =>
  (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

const toNumber = (value: number | string) => Number(value);
const toNullableNumber = (value: number | string | null) => (value == null ? null : Number(value));

export function productFromRow(row: ProductRow): Product {
  return {
    id: row.id,
    title: row.title,
    category: pick<Category>(CATEGORIES, row.category, "Cuisine"),
    price: toNumber(row.price),
    dimensions: row.dimensions,
    materials: row.materials ?? [],
    image: row.image_url,
    gallery: row.gallery ?? [],
    description: row.description,
    stock: pick<StockStatus>(STOCK_STATUSES, row.stock, "En stock"),
    featured: row.featured,
    ...(row.badge ? { badge: row.badge } : {}),
    allowStandard: row.allow_standard,
    allowCustom: row.allow_custom,
  };
}

export function productToRow(product: Product): Omit<ProductRow, "materials" | "gallery"> & {
  materials: string[];
  gallery: string[];
} {
  return {
    id: product.id,
    title: product.title,
    category: product.category,
    price: product.price,
    dimensions: product.dimensions,
    materials: product.materials,
    image_url: product.image,
    gallery: product.gallery,
    description: product.description,
    stock: product.stock,
    featured: product.featured,
    badge: product.badge ?? null,
    allow_standard: product.allowStandard,
    allow_custom: product.allowCustom,
  };
}

export function orderFromRow(row: OrderRow): Order {
  return {
    id: row.id,
    reference: row.reference,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email,
      city: row.customer_city,
      address: row.customer_address,
    },
    items: (row.items ?? []).map((item) => ({
      productId: item.product_id,
      title: item.title,
      quantity: item.quantity,
      price: toNumber(item.unit_price),
    })),
    total: toNumber(row.total),
    status: pick<OrderStatus>(ORDER_STATUSES, row.status, "En attente"),
    notes: row.notes,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
    deliveredAt: row.delivered_at ?? null,
    accountId: row.user_id ?? null,
  };
}

export function quoteFromRow(row: QuoteRow): QuoteRequest {
  return {
    id: row.id,
    reference: row.reference,
    source: row.source === "contact" ? "contact" : "produit",
    productId: row.product_id,
    productTitle: row.product_title,
    productCategory: row.product_category,
    widthCm: toNullableNumber(row.width_cm),
    heightCm: toNullableNumber(row.height_cm),
    depthCm: toNullableNumber(row.depth_cm),
    material: row.material,
    budget: row.budget,
    notes: row.notes,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email,
      city: row.customer_city,
      address: null,
    },
    quotedPrice: toNullableNumber(row.quoted_price),
    adminNotes: row.admin_notes,
    status: pick<QuoteStatus>(QUOTE_STATUSES, row.status, "En attente"),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deliveredAt: row.delivered_at ?? null,
    accountId: row.user_id ?? null,
  };
}

// ---------------------------------------------------------------------------
// Requêtes
// ---------------------------------------------------------------------------

function client() {
  if (!supabase) throw new Error("Supabase n'est pas configuré (VITE_SUPABASE_URL manquant).");
  return supabase;
}

/** Erreur lisible en français à partir d'une erreur PostgREST / Postgres. */
export function toFriendlyError(error: PostgrestError | Error): Error {
  const code = "code" in error ? error.code : undefined;
  if (code === "42501" || code === "PGRST301") {
    return new Error("Accès refusé : reconnectez-vous avec un compte administrateur.");
  }
  // .single() sans ligne : élément supprimé entre-temps ou masqué par les règles RLS.
  if (code === "PGRST116") {
    return new Error("Élément introuvable ou accès refusé. Actualisez la page.");
  }
  // Table absente : le fichier db/schema.sql à jour n'a pas encore été exécuté.
  // Colonne ou catégorie inconnue : base créée avant les photos multiples et les
  // catégories Bureau / Habillage mural.
  if (
    code === "PGRST205" ||
    code === "42P01" ||
    code === "PGRST204" ||
    (code === "23514" && error.message.includes("products_category_check"))
  ) {
    return new Error(
      "Base Supabase pas à jour : exécutez la dernière version de db/schema.sql dans l'éditeur SQL.",
    );
  }
  if (code === "23505") return new Error("Cet identifiant existe déjà.");
  // Les fonctions place_order / submit_quote renvoient des messages déjà en français.
  if (code === "22023" || code === "P0001") return new Error(error.message);
  if (error.message.includes("Failed to fetch")) {
    return new Error("Connexion impossible. Vérifiez votre réseau et réessayez.");
  }
  return new Error(error.message || "Une erreur inattendue est survenue.");
}

async function run<T>(promise: PromiseLike<{ data: T | null; error: PostgrestError | null }>) {
  const { data, error } = await promise;
  if (error) throw toFriendlyError(error);
  return data as T;
}

export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  let query = client()
    .from("products")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (signal) query = query.abortSignal(signal);
  const rows = await run<ProductRow[]>(query);
  return rows.map(productFromRow);
}

export async function createProduct(product: Product): Promise<Product> {
  const row = await run<ProductRow>(
    client().from("products").insert(productToRow(product)).select().single(),
  );
  return productFromRow(row);
}

export async function updateProduct(product: Product): Promise<Product> {
  const { id, ...changes } = productToRow(product);
  const row = await run<ProductRow>(
    client().from("products").update(changes).eq("id", id).select().single(),
  );
  return productFromRow(row);
}

export async function deleteProduct(id: string): Promise<void> {
  await run(client().from("products").delete().eq("id", id));
}

/** Importe des produits sans écraser ceux qui existent déjà (même id). */
export async function importProducts(products: Product[]): Promise<void> {
  const rows = products.map((product, index) => ({
    ...productToRow(product),
    sort_order: (index + 1) * 10,
  }));
  await run(client().from("products").upsert(rows, { onConflict: "id", ignoreDuplicates: true }));
}

/**
 * Envoie une photo de produit dans Supabase Storage (bucket « produits », admin
 * uniquement) et renvoie son lien public, à enregistrer dans image_url.
 */
export async function uploadProductImage(file: Blob, name: string): Promise<string> {
  if (!(PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("Format non accepté : choisissez une photo JPG, PNG ou WebP.");
  }
  if (file.size > PRODUCT_IMAGE_MAX_BYTES) throw new Error("Photo trop lourde : 5 Mo maximum.");
  const bucket = client().storage.from(PRODUCT_IMAGES_BUCKET);
  const path = productImagePath(name, file.type);
  const { error } = await bucket.upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(storageErrorMessage(error.message));
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** Crée la commande côté base (prix recalculés) et renvoie sa référence. */
export async function placeOrder(
  input: CheckoutInput,
  lines: { productId: string; quantity: number }[],
): Promise<string> {
  return run<string>(
    client().rpc("place_order", {
      customer: {
        name: input.customer.name,
        phone: input.customer.phone,
        email: input.customer.email,
        city: input.customer.city,
        address: input.customer.address,
      },
      items: lines.map((line) => ({ product_id: line.productId, quantity: line.quantity })),
      notes: input.notes,
    }),
  );
}

/** Enregistre une demande de devis et renvoie sa référence (DEV-AAAA-00000). */
export async function submitQuote(input: QuoteInput): Promise<string> {
  return run<string>(
    client().rpc("submit_quote", {
      request: {
        source: input.source,
        product_id: input.productId,
        product_category: input.productCategory,
        width_cm: input.widthCm,
        height_cm: input.heightCm,
        depth_cm: input.depthCm,
        material: input.material,
        budget: input.budget,
        notes: input.notes,
        customer_name: input.customer.name,
        customer_phone: input.customer.phone,
        customer_city: input.customer.city,
        customer_email: input.customer.email,
      },
    }),
  );
}

export async function fetchOrders(): Promise<Order[]> {
  const rows = await run<OrderRow[]>(
    client().from("orders").select("*").order("created_at", { ascending: false }).limit(500),
  );
  return rows.map(orderFromRow);
}

export async function updateOrder(id: string, patch: OrderPatch): Promise<Order> {
  const changes: Record<string, unknown> = {};
  if (patch.status !== undefined) changes["status"] = patch.status;
  if (patch.adminNotes !== undefined) changes["admin_notes"] = patch.adminNotes;
  const row = await run<OrderRow>(
    client().from("orders").update(changes).eq("id", id).select().single(),
  );
  return orderFromRow(row);
}

export async function fetchQuotes(): Promise<QuoteRequest[]> {
  const rows = await run<QuoteRow[]>(
    client()
      .from("quote_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),
  );
  return rows.map(quoteFromRow);
}

export async function updateQuote(id: string, patch: QuotePatch): Promise<QuoteRequest> {
  const changes: Record<string, unknown> = {};
  if (patch.status !== undefined) changes["status"] = patch.status;
  if (patch.quotedPrice !== undefined) changes["quoted_price"] = patch.quotedPrice;
  if (patch.adminNotes !== undefined) changes["admin_notes"] = patch.adminNotes;
  const row = await run<QuoteRow>(
    client().from("quote_requests").update(changes).eq("id", id).select().single(),
  );
  return quoteFromRow(row);
}

// ---------------------------------------------------------------------------
// Espace client (compte connecté) : uniquement ses propres commandes et devis
// ---------------------------------------------------------------------------

/** Commandes du client connecté (fonction my_orders, sans les notes internes). */
export async function fetchMyOrders(): Promise<Order[]> {
  const rows = await run<Omit<OrderRow, "admin_notes">[]>(client().rpc("my_orders"));
  return rows.map((row) => orderFromRow({ ...row, admin_notes: null }));
}

/** Demandes de devis du client connecté (fonction my_quotes, sans les notes internes). */
export async function fetchMyQuotes(): Promise<QuoteRequest[]> {
  const rows = await run<Omit<QuoteRow, "admin_notes">[]>(client().rpc("my_quotes"));
  return rows.map((row) => quoteFromRow({ ...row, admin_notes: null }));
}

// ---------------------------------------------------------------------------
// Réglages d'affichage (table site_settings, ligne « accueil »)
// ---------------------------------------------------------------------------

export async function fetchHomeSettings(signal?: AbortSignal): Promise<HomeSettings> {
  let query = client().from("site_settings").select("content").eq("id", "accueil");
  if (signal) query = query.abortSignal(signal);
  const row = await run<{ content: unknown } | null>(query.maybeSingle());
  return homeSettingsFrom(row?.content);
}

export async function saveHomeSettings(settings: HomeSettings): Promise<HomeSettings> {
  const row = await run<{ content: unknown }>(
    client()
      .from("site_settings")
      .update({ content: settings })
      .eq("id", "accueil")
      .select("content")
      .single(),
  );
  return homeSettingsFrom(row.content);
}
