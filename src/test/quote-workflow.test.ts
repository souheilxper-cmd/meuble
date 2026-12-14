import { describe, expect, it } from "vitest";
import {
  DEMO_QUOTES,
  ORDER_STATUSES,
  QUOTE_STATUSES,
  type Order,
  type OrderStatus,
  type QuoteRequest,
  type QuoteStatus,
} from "@/data/orders";
import { INITIAL_PRODUCTS } from "@/data/products";
import {
  checkoutSchema,
  contactSchema,
  parseForm,
  parseStandardDimensions,
  quoteFormSchema,
} from "@/lib/forms";
import {
  formatCustomDimensions,
  orderWhatsAppMessage,
  quoteWhatsAppMessage,
  toInternationalNumber,
  whatsappUrl,
} from "@/lib/contact";
import { productFromRow, productToRow, quoteFromRow, type QuoteRow } from "@/lib/api";

const formData = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

const validQuote = {
  width: "280",
  height: "295,5",
  depth: "60",
  material: "Noyer",
  notes: "  Teinte claire  ",
  name: "Syrine Gharbi",
  phone: "55 714 820",
  city: "Gammarth",
  email: "",
};

describe("Formulaire sur-mesure", () => {
  it("accepte une demande complète et convertit les dimensions en nombres", () => {
    const result = parseForm(quoteFormSchema({ depthRequired: true }), formData(validQuote));
    expect(result.errors).toBeNull();
    expect(result.data).toMatchObject({
      width: 280,
      height: 295.5,
      depth: 60,
      notes: "Teinte claire",
      email: null,
    });
  });

  it("signale chaque champ manquant ou invalide en français", () => {
    const result = parseForm(
      quoteFormSchema({ depthRequired: true }),
      formData({
        ...validQuote,
        width: "",
        depth: "5000",
        material: "",
        phone: "123",
        email: "x@",
      }),
    );
    expect(result.data).toBeNull();
    expect(result.errors).toMatchObject({
      width: "Largeur requise",
      depth: "Entre 1 et 2000 cm",
      material: "Choisissez un bois ou une finition",
      phone: "Numéro invalide (8 chiffres minimum)",
      email: "Adresse e-mail invalide",
    });
  });

  it("rend la profondeur facultative pour les portes", () => {
    const result = parseForm(
      quoteFormSchema({ depthRequired: false }),
      formData({ ...validQuote, depth: "" }),
    );
    expect(result.data?.depth).toBeNull();
  });

  it("pré-remplit les dimensions à partir du libellé standard du produit", () => {
    expect(parseStandardDimensions("L 320 × P 65 × H 240 cm")).toEqual({
      width: "320",
      height: "240",
      depth: "65",
    });
    expect(parseStandardDimensions("L 110 × H 240 cm").depth).toBe("");
    expect(parseStandardDimensions("Lit 180 × 200 cm · 2 chevets")).toEqual({
      width: "",
      height: "",
      depth: "",
    });
  });
});

describe("Commande et contact", () => {
  it("exige l'adresse de livraison mais pas l'e-mail", () => {
    const result = parseForm(
      checkoutSchema,
      formData({ name: "Ines Ben Salah", phone: "+216 22 418 630", city: "La Marsa", address: "" }),
    );
    expect(result.errors).toEqual({ address: "Adresse de livraison requise" });
  });

  it("accepte un projet global depuis la page contact", () => {
    const result = parseForm(
      contactSchema,
      formData({ name: "Walid", phone: "52210678", project: "Cuisine", budget: "", message: "" }),
    );
    expect(result.data).toMatchObject({ project: "Cuisine", budget: null, city: null });
  });
});

describe("Liens WhatsApp", () => {
  it("ajoute l'indicatif tunisien aux numéros à 8 chiffres", () => {
    expect(toInternationalNumber("22 418 630")).toBe("21622418630");
    expect(toInternationalNumber("+216 22 418 630")).toBe("21622418630");
    expect(toInternationalNumber("00216 22-418-630")).toBe("21622418630");
    expect(toInternationalNumber("+33 6 12 34 56 78")).toBe("33612345678");
    expect(toInternationalNumber("123")).toBeNull();
  });

  it("pré-remplit le message du devis avec la référence, les dimensions et le prix", () => {
    const quote: QuoteRequest = { ...DEMO_QUOTES[0]!, quotedPrice: 9800 };
    const message = quoteWhatsAppMessage(quote);
    expect(message).toContain("Bonjour Syrine");
    expect(message).toContain(quote.reference);
    expect(message).toContain("L 420 × H 295 × P 65 cm");
    expect(message).toMatch(/9\s?800 DT/);
    const url = whatsappUrl(quote.customer.phone, message);
    expect(url).toMatch(/^https:\/\/wa\.me\/21655714820\?text=/);
    expect(decodeURIComponent(url!.split("text=")[1]!)).toBe(message);
  });

  it("adapte le message du devis à son avancement", () => {
    const quote: QuoteRequest = { ...DEMO_QUOTES[0]!, quotedPrice: 9800 };
    const question = "Souhaitez-vous que nous lancions la fabrication ?";
    const expected: Record<QuoteStatus, string> = {
      "En attente": question,
      "Devis envoyé": question,
      Confirmé: "Votre projet est bien confirmé",
      "En fabrication": "Votre projet est en cours de fabrication",
      Livré: "Votre projet a bien été livré",
      Annulé: "Votre demande a été annulée",
    };
    for (const status of QUOTE_STATUSES) {
      const message = quoteWhatsAppMessage({ ...quote, status });
      expect(message).toContain(quote.reference);
      expect(message).toContain(expected[status]);
      // Une fois le devis accepté ou annulé : ni prix, ni question sur la fabrication.
      const isOffer = expected[status] === question;
      expect(message.includes(question)).toBe(isOffer);
      expect(/9\s?800 DT/.test(message)).toBe(isOffer);
    }
  });

  it("adapte le message de la commande à son avancement", () => {
    const order: Omit<Order, "status"> = {
      id: "commande-1",
      reference: "CMD-2026-01001",
      customer: DEMO_QUOTES[0]!.customer,
      items: [{ productId: "table-basse", title: "Table basse", quantity: 2, price: 1200 }],
      total: 2400,
      notes: null,
      adminNotes: null,
      createdAt: "2026-12-02T08:45:00Z",
    };
    const expected: Record<OrderStatus, string> = {
      "En attente": "Merci pour votre commande CMD-2026-01001 chez BS Meuble",
      Confirmé: "Votre commande est bien confirmée",
      "En fabrication": "Votre commande est en cours de fabrication",
      Livré: "Votre commande a bien été livrée",
      Annulé: "Votre commande a été annulée",
    };
    for (const status of ORDER_STATUSES) {
      const message = orderWhatsAppMessage({ ...order, status });
      expect(message).toContain(expected[status]);
      expect(message).toContain("CMD-2026-01001");
      expect(message.includes("Merci pour votre commande")).toBe(status === "En attente");
      expect(message).toContain("• Table basse × 2");
      expect(message).toMatch(/Total : 2\s?400 DT/);
      // Plus de livraison à organiser une fois la commande livrée ou annulée.
      const toDeliver = status !== "Livré" && status !== "Annulé";
      expect(message.includes("convenir de la date de livraison")).toBe(toDeliver);
    }
  });

  it("n'affiche que les dimensions connues", () => {
    expect(formatCustomDimensions({ widthCm: 110, heightCm: 240, depthCm: null })).toBe(
      "L 110 × H 240 cm",
    );
    expect(formatCustomDimensions({ widthCm: null, heightCm: null, depthCm: null })).toBeNull();
  });
});

describe("Conversion des lignes Supabase", () => {
  it("fait l'aller-retour produit ↔ ligne SQL sans perte", () => {
    // Une réalisation sur devis (photo du site) et un produit en vente standard ajouté par l'admin.
    const standard = {
      ...INITIAL_PRODUCTS[0]!,
      id: "table-basse",
      price: 1200,
      badge: "Nouveau",
      allowStandard: true,
    };
    const gallery = INITIAL_PRODUCTS.find((product) => product.gallery.length > 1)!;
    for (const product of [INITIAL_PRODUCTS[0]!, standard, gallery]) {
      const row = productToRow(product);
      expect(row).toMatchObject({
        image_url: product.image,
        gallery: product.gallery,
        allow_standard: product.allowStandard,
        price: product.price,
      });
      expect(productFromRow(row)).toEqual(product);
    }
    // Base pas encore mise à jour (sans colonne gallery) : galerie vide.
    const { gallery: _missing, ...oldRow } = productToRow(gallery);
    expect(productFromRow(oldRow).gallery).toEqual([]);
  });

  it("convertit les montants numeric renvoyés en texte", () => {
    const row: QuoteRow = {
      id: "1",
      reference: "DEV-2026-01001",
      source: "produit",
      product_id: "dressing-arc",
      product_title: "Dressing Arc",
      product_category: "Dressing",
      width_cm: "280.0",
      height_cm: 295,
      depth_cm: null,
      material: "Noyer",
      budget: null,
      notes: "",
      customer_name: "Syrine",
      customer_phone: "55714820",
      customer_city: null,
      customer_email: null,
      quoted_price: "9800.000",
      admin_notes: null,
      status: "Statut inconnu",
      created_at: "2026-12-02T08:45:00Z",
      updated_at: "2026-12-02T08:45:00Z",
    };
    expect(quoteFromRow(row)).toMatchObject({
      widthCm: 280,
      heightCm: 295,
      depthCm: null,
      quotedPrice: 9800,
      status: "En attente",
    });
  });
});
