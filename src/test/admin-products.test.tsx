import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminProducts } from "@/components/admin/admin-products";
import { INITIAL_PRODUCTS, productPhotos } from "@/data/products";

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
/** Photos principales et galeries du catalogue de départ, toutes servies par le site. */
const SITE_PHOTOS = INITIAL_PRODUCTS.flatMap(productPhotos).length;

function setShop(mode: "supabase" | "local") {
  const uploadProductImage = vi.fn(
    async (_file: Blob, name: string) => `${STORAGE_URL}${name}-abc.webp`,
  );
  const transferSitePhotos = vi.fn(async (onProgress?: (done: number, total: number) => void) => {
    onProgress?.(1, SITE_PHOTOS);
    return SITE_PHOTOS;
  });
  const saveProduct = vi.fn(async () => {});
  shop.value = {
    products: INITIAL_PRODUCTS,
    mode,
    catalogStatus: "ready",
    saveProduct,
    deleteProduct: vi.fn(),
    importStarterCatalog: vi.fn(),
    uploadProductImage,
    transferSitePhotos,
  };
  return { uploadProductImage, transferSitePhotos, saveProduct };
}

const openEditor = (title: string) => {
  fireEvent.click(screen.getByRole("button", { name: `Modifier ${title}` }));
  return screen.getByLabelText("Photo *") as HTMLInputElement;
};
const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]');
const galleryInput = () => document.querySelectorAll<HTMLInputElement>('input[type="file"]')[1];

beforeEach(() => {
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("admin › photos des produits", () => {
  it("propose d'envoyer les photos du site dans Supabase", async () => {
    const { transferSitePhotos } = setShop("supabase");
    render(<AdminProducts />);
    expect(SITE_PHOTOS).toBe(55);
    expect(screen.getByText("55 photos encore sur le site, pas dans Supabase")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Envoyer les photos dans Supabase/ }));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("55 photos envoyées dans Supabase."),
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

describe("admin › plusieurs photos par meuble", () => {
  it("change la photo principale, ajoute un lien et enregistre la galerie", async () => {
    const { saveProduct } = setShop("local");
    render(<AdminProducts />);
    const image = openEditor("Lit Velours Doré");
    expect(image.value).toBe("/produits/chambre-01.webp");
    expect(screen.getByText("(1/12) · autres angles, même pièce")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mettre la photo 2 en principale" }));
    expect(image.value).toBe("/produits/chambre-02.webp");

    const link = screen.getByLabelText("Lien d'une autre photo");
    fireEvent.change(link, { target: { value: "/produits/chambre-03.webp" } });
    fireEvent.keyDown(link, { key: "Enter" });
    expect(screen.getByText("(2/12) · autres angles, même pièce")).toBeInTheDocument();
    fireEvent.change(link, { target: { value: "chambre.jpg" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Lien d'image invalide"));
    fireEvent.change(link, { target: { value: "/produits/chambre-02.webp" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(toast.error).toHaveBeenCalledWith("Cette photo est déjà dans la fiche.");

    fireEvent.click(screen.getByRole("button", { name: "Retirer la photo 3" }));
    fireEvent.submit(image.form!);
    await waitFor(() => expect(saveProduct).toHaveBeenCalledTimes(1));
    expect(saveProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "lit-velours-dore",
        image: "/produits/chambre-02.webp",
        gallery: ["/produits/chambre-01.webp"],
      }),
      false,
    );
  });

  it("envoie plusieurs photos d'un coup dans la galerie", async () => {
    const { uploadProductImage } = setShop("supabase");
    render(<AdminProducts />);
    openEditor("Lit Velours Doré");
    const files = [
      new File(["a"], "angle-1.jpg", { type: "image/jpeg" }),
      new File(["b"], "angle-2.png", { type: "image/png" }),
    ];
    fireEvent.change(galleryInput()!, { target: { files } });
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "2 photos ajoutées à la galerie. Enregistrez le meuble pour l'appliquer.",
      ),
    );
    expect(uploadProductImage).toHaveBeenCalledTimes(2);
    expect(uploadProductImage).toHaveBeenCalledWith(files[1], "lit-velours-dore");
    expect(screen.getByText("(3/12) · autres angles, même pièce")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retirer la photo 4" })).toBeInTheDocument();
  });
});
