import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminProducts } from "@/components/admin/admin-products";
import { INITIAL_PRODUCTS } from "@/data/products";

// Boutique simulée : on vérifie l'écran admin sans base Supabase réelle.
const shop = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/store/shop", () => ({ useShop: () => shop.value }));
vi.mock("sonner", () => ({ toast }));

// Les interrupteurs Radix mesurent leur taille ; jsdom n'a pas ResizeObserver.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const STORAGE_URL = "https://demo.supabase.co/storage/v1/object/public/produits/";

function setShop(mode: "supabase" | "local") {
  const uploadProductImage = vi.fn(
    async (_file: Blob, name: string) => `${STORAGE_URL}${name}-abc.webp`,
  );
  const transferSitePhotos = vi.fn(async (onProgress?: (done: number, total: number) => void) => {
    onProgress?.(1, INITIAL_PRODUCTS.length);
    return INITIAL_PRODUCTS.length;
  });
  shop.value = {
    products: INITIAL_PRODUCTS,
    mode,
    catalogStatus: "ready",
    saveProduct: vi.fn(),
    deleteProduct: vi.fn(),
    importStarterCatalog: vi.fn(),
    uploadProductImage,
    transferSitePhotos,
  };
  return { uploadProductImage, transferSitePhotos };
}

const openEditor = (title: string) => {
  fireEvent.click(screen.getByRole("button", { name: `Modifier ${title}` }));
  return screen.getByLabelText("Photo *") as HTMLInputElement;
};
const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]');

beforeEach(() => {
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("admin › photos des produits", () => {
  it("propose d'envoyer les photos du site dans Supabase", async () => {
    const { transferSitePhotos } = setShop("supabase");
    render(<AdminProducts />);
    expect(screen.getByText("14 photos encore sur le site, pas dans Supabase")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Envoyer les photos dans Supabase/ }));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("14 photos envoyées dans Supabase."),
    );
    expect(transferSitePhotos).toHaveBeenCalledTimes(1);
  });

  it("envoie la photo choisie et la met dans le formulaire", async () => {
    const { uploadProductImage } = setShop("supabase");
    render(<AdminProducts />);
    const image = openEditor("Mur TV Marbre LED");
    expect(image.value).toBe("/produits/table-tv-01.webp");
    const file = new File(["photo"], "salon.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput()!, { target: { files: [file] } });
    await waitFor(() => expect(image.value).toBe(`${STORAGE_URL}mur-tv-marbre-led-abc.webp`));
    expect(uploadProductImage).toHaveBeenCalledWith(file, "mur-tv-marbre-led");
  });

  it("refuse un format que le stockage n'accepte pas", () => {
    const { uploadProductImage } = setShop("supabase");
    render(<AdminProducts />);
    openEditor("Mur TV Marbre LED");
    const gif = new File(["gif"], "anim.gif", { type: "image/gif" });
    fireEvent.change(fileInput()!, { target: { files: [gif] } });
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Format non accepté"));
    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it("en mode démo, garde le lien d'image sans envoi", () => {
    setShop("local");
    render(<AdminProducts />);
    expect(screen.queryByText(/encore sur le site/)).not.toBeInTheDocument();
    openEditor("Mur TV Marbre LED");
    expect(fileInput()).toBeNull();
    expect(screen.getByText(/Mode démo : collez le lien d'une image/)).toBeInTheDocument();
  });
});
