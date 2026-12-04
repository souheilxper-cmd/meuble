import { describe, expect, it } from "vitest";
import { orderFromRow, type OrderRow } from "@/lib/api";
import { friendlyAuthError } from "@/lib/auth-errors";
import { parseForm, profileSchema, signInSchema, signUpSchema } from "@/lib/forms";

const formData = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

const validSignUp = {
  name: "Ines Ben Salah",
  phone: "22 418 630",
  city: "La Marsa",
  email: " ines@exemple.tn ",
  password: " secret 123",
};

describe("comptes clients", () => {
  it("valide une inscription et garde le mot de passe tel quel", () => {
    const result = parseForm(signUpSchema, formData(validSignUp));
    expect(result.errors).toBeNull();
    expect(result.data).toEqual({
      name: "Ines Ben Salah",
      phone: "22 418 630",
      city: "La Marsa",
      email: "ines@exemple.tn",
      password: " secret 123",
    });
  });

  it("refuse un e-mail manquant et un mot de passe trop court", () => {
    const result = parseForm(
      signUpSchema,
      formData({ ...validSignUp, email: "", password: "123" }),
    );
    expect(result.errors).toEqual({ email: "E-mail requis", password: "8 caractères minimum" });
  });

  it("demande e-mail et mot de passe pour se connecter", () => {
    const result = parseForm(signInSchema, formData({ email: "pas-un-email", password: "" }));
    expect(result.errors).toEqual({
      email: "Adresse e-mail invalide",
      password: "Mot de passe requis",
    });
  });

  it("accepte un profil sans adresse", () => {
    const result = parseForm(
      profileSchema,
      formData({ name: "Ines", phone: "22418630", city: "Tunis", address: "  " }),
    );
    expect(result.data).toMatchObject({ name: "Ines", address: null });
  });

  it("traduit les erreurs Supabase Auth", () => {
    expect(
      friendlyAuthError({ message: "User already registered", code: "user_already_exists" }),
    ).toBe("Un compte existe déjà avec cet e-mail. Connectez-vous.");
    expect(friendlyAuthError({ message: "Invalid login credentials" })).toBe(
      "E-mail ou mot de passe incorrect.",
    );
  });

  it("rattache une commande à son compte client", () => {
    const row: OrderRow = {
      id: "o1",
      reference: "CMD-2026-01001",
      customer_name: "Ines",
      customer_phone: "22418630",
      customer_email: null,
      customer_city: "Tunis",
      customer_address: "1 rue",
      items: [{ product_id: "tv-onde", title: "Meuble TV", quantity: 1, unit_price: "1890.000" }],
      total: "1890.000",
      status: "Livré",
      notes: null,
      admin_notes: null,
      created_at: "2026-12-01T10:00:00Z",
      user_id: "u1",
    };
    expect(orderFromRow(row)).toMatchObject({ accountId: "u1", total: 1890, status: "Livré" });
    // Lignes renvoyées par my_orders() : pas de colonne user_id.
    const { user_id: _omitted, ...withoutAccount } = row;
    expect(orderFromRow(withoutAccount).accountId).toBeNull();
  });
});
