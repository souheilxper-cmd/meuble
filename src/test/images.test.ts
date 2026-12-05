import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isSitePhoto,
  prepareProductImage,
  productImagePath,
  PRODUCT_IMAGE_MAX_BYTES,
  storageErrorMessage,
} from "@/lib/images";

// Faux client Supabase : on vérifie ce qui est envoyé au bucket « produits ».
const storage = vi.hoisted(() => ({
  bucket: "",
  upload: vi.fn(),
  getPublicUrl: vi.fn((path: string) => ({
    data: { publicUrl: `https://demo.supabase.co/storage/v1/object/public/produits/${path}` },
  })),
}));
vi.mock("@/lib/supabase", () => ({
  supabase: {
    storage: {
      from: (bucket: string) => {
        storage.bucket = bucket;
        return { upload: storage.upload, getPublicUrl: storage.getPublicUrl };
      },
    },
  },
}));

const { uploadProductImage } = await import("@/lib/api");

afterEach(() => {
  vi.unstubAllGlobals();
  storage.upload.mockReset();
});

describe("photos des produits", () => {
  it("reconnaît les photos encore servies par le site", () => {
    expect(isSitePhoto("/produits/porte-entree-01.webp")).toBe(true);
    expect(
      isSitePhoto("https://demo.supabase.co/storage/v1/object/public/produits/porte.webp"),
    ).toBe(false);
    expect(isSitePhoto("//cdn.example.com/porte.webp")).toBe(false);
    expect(isSitePhoto("")).toBe(false);
  });

  it("donne à chaque photo un nom de fichier lisible et unique", () => {
    const now = Date.UTC(2026, 11, 5);
    const path = productImagePath("Porte « Été » Double", "image/webp", now);
    expect(path).toMatch(new RegExp(`^porte-ete-double-${now.toString(36)}[a-z0-9]+\\.webp$`));
    expect(productImagePath("Cuisine", "image/png", now)).toMatch(/^cuisine-.+\.png$/);
    expect(productImagePath("Cuisine", "image/jpeg", now)).toMatch(/\.jpg$/);
    expect(productImagePath("!!!", "image/jpeg", now)).toMatch(/^produit-/);
    expect(productImagePath("x".repeat(200), "image/webp", now).split("-")[0]).toHaveLength(60);
    expect(productImagePath("Cuisine", "image/webp", now)).not.toBe(
      productImagePath("Cuisine", "image/webp", now),
    );
  });

  it("traduit les erreurs du stockage Supabase", () => {
    expect(storageErrorMessage("Bucket not found")).toContain("db/schema.sql");
    expect(storageErrorMessage("new row violates row-level security policy")).toContain(
      "administrateur",
    );
    expect(storageErrorMessage("The object exceeded the maximum allowed size")).toContain("5 Mo");
    expect(storageErrorMessage("mime type image/gif is not supported")).toContain("JPG");
    expect(storageErrorMessage("TypeError: Failed to fetch")).toContain("réseau");
    expect(storageErrorMessage("Erreur inconnue")).toBe("Erreur inconnue");
    expect(storageErrorMessage("")).toContain("réessayez");
  });

  it("garde la photo d'origine quand le navigateur ne sait pas la convertir", async () => {
    const file = new Blob(["photo"], { type: "image/jpeg" });
    expect(await prepareProductImage(file)).toBe(file);
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.reject(new Error("format inconnu"))),
    );
    expect(await prepareProductImage(file)).toBe(file);
  });

  it("envoie la photo dans le bucket produits et renvoie son lien public", async () => {
    storage.upload.mockResolvedValue({ error: null });
    const file = new Blob(["photo"], { type: "image/webp" });
    const url = await uploadProductImage(file, "Mur TV Marbre LED");
    expect(storage.bucket).toBe("produits");
    const [path, sent, options] = storage.upload.mock.calls[0] as [string, Blob, object];
    expect(path).toMatch(/^mur-tv-marbre-led-[a-z0-9]+\.webp$/);
    expect(sent).toBe(file);
    expect(options).toMatchObject({ contentType: "image/webp", upsert: false });
    expect(url).toBe(`https://demo.supabase.co/storage/v1/object/public/produits/${path}`);
  });

  it("refuse les formats et les tailles que le bucket n'accepte pas", async () => {
    await expect(
      uploadProductImage(new Blob(["gif"], { type: "image/gif" }), "porte"),
    ).rejects.toThrow("Format non accepté");
    const heavy = new Blob([new Uint8Array(PRODUCT_IMAGE_MAX_BYTES + 1)], { type: "image/jpeg" });
    await expect(uploadProductImage(heavy, "porte")).rejects.toThrow("5 Mo");
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("explique un refus du stockage", async () => {
    storage.upload.mockResolvedValue({
      error: { message: "new row violates row-level security policy" },
    });
    await expect(
      uploadProductImage(new Blob(["photo"], { type: "image/jpeg" }), "porte"),
    ).rejects.toThrow("compte administrateur");
  });
});
