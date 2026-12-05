/** Photos des produits : préparation avant l'envoi dans Supabase Storage (bucket « produits »). */

export const PRODUCT_IMAGES_BUCKET = "produits";
export const PRODUCT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
/** Limite du bucket (db/schema.sql). */
export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
/** Côté le plus long d'une photo envoyée, en pixels. */
const MAX_SIDE = 1600;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Photo servie par le site lui-même (public/produits), pas encore dans Supabase Storage. */
export const isSitePhoto = (url: string) => /^\/(?!\/)/.test(url);

/** Nom de fichier unique dans le bucket : « porte-double-voile-m4x2k9.webp ». */
export function productImagePath(name: string, type: string, now = Date.now()) {
  const base =
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "produit";
  const random = Math.random().toString(36).slice(2, 6);
  return `${base}-${now.toString(36)}${random}.${EXTENSIONS[type] ?? "jpg"}`;
}

/** Message clair pour une erreur de Supabase Storage. */
export function storageErrorMessage(message: string) {
  const text = message.toLowerCase();
  if (text.includes("bucket not found")) {
    return "Le stockage des photos n'existe pas encore : exécutez la dernière version de db/schema.sql dans Supabase.";
  }
  if (
    text.includes("row-level security") ||
    text.includes("unauthorized") ||
    text.includes("403")
  ) {
    return "Envoi refusé : reconnectez-vous avec un compte administrateur.";
  }
  if (text.includes("maximum allowed size") || text.includes("too large")) {
    return "Photo trop lourde : 5 Mo maximum.";
  }
  if (text.includes("mime type"))
    return "Format non accepté : choisissez une photo JPG, PNG ou WebP.";
  if (text.includes("failed to fetch"))
    return "Connexion impossible. Vérifiez votre réseau et réessayez.";
  return message || "L'envoi de la photo a échoué, réessayez.";
}

/**
 * Réduit une photo avant l'envoi : 1600 px au plus, en WebP. Retire aussi les
 * métadonnées (position GPS du téléphone). Garde le fichier d'origine si le
 * navigateur ne sait pas le convertir, ou s'il est déjà léger et à la bonne taille.
 */
export async function prepareProductImage(file: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.type === "image/webp" && file.size <= 600 * 1024) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    return blob?.type === "image/webp" ? blob : file;
  } catch {
    return file;
  }
}
