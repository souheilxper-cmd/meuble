import { z } from "zod";
import { digitsOf } from "@/lib/contact";

/** Champ texte obligatoire (message d'erreur en français). */
const requiredText = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, `${max} caractères maximum`);

/** Champ texte facultatif : une valeur vide devient null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum`)
    .transform((value) => (value === "" ? null : value));

const name = requiredText("Nom complet requis", 120).refine(
  (value) => value.length >= 2,
  "Nom trop court",
);

const phone = requiredText("Téléphone requis", 30).refine((value) => {
  const length = digitsOf(value).length;
  return length >= 8 && length <= 15;
}, "Numéro invalide (8 chiffres minimum)");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const email = optionalText(160).refine(
  (value) => value === null || EMAIL_PATTERN.test(value),
  "Adresse e-mail invalide",
);

const requiredEmail = requiredText("E-mail requis", 160).refine(
  (value) => EMAIL_PATTERN.test(value),
  "Adresse e-mail invalide",
);

/** Mot de passe tel que saisi (jamais tronqué), limite bcrypt de Supabase : 72. */
const password = z.string().min(8, "8 caractères minimum").max(72, "72 caractères maximum");

/** Dimension en cm saisie dans un champ texte/numérique (accepte « 60,5 »). */
const dimension = (label: string, required: boolean) =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (value === "") {
        if (required) ctx.addIssue({ code: "custom", message: `${label} requise` });
        return null;
      }
      const parsed = Number(value.replace(",", "."));
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 2000) {
        ctx.addIssue({ code: "custom", message: "Entre 1 et 2000 cm" });
        return null;
      }
      return Math.round(parsed * 10) / 10;
    });

/** Formulaire « Sur-mesure » de la fiche produit. */
export const quoteFormSchema = ({ depthRequired }: { depthRequired: boolean }) =>
  z.object({
    width: dimension("Largeur", true),
    height: dimension("Hauteur", true),
    depth: dimension("Profondeur", depthRequired),
    material: requiredText("Choisissez un bois ou une finition", 80),
    notes: z.string().trim().max(2000, "2000 caractères maximum"),
    name,
    phone,
    city: requiredText("Ville requise", 80),
    email,
  });

/** Formulaire de commande du panier (taille standard). */
export const checkoutSchema = z.object({
  name,
  phone,
  city: requiredText("Ville requise", 80),
  address: requiredText("Adresse de livraison requise", 300),
  email,
  notes: optionalText(2000),
});

/** Formulaire de la page Contact (projet global). */
export const contactSchema = z.object({
  name,
  phone,
  email,
  city: optionalText(80),
  project: requiredText("Choisissez un univers", 60),
  budget: optionalText(80),
  message: z.string().trim().max(2000, "2000 caractères maximum"),
});

/** Création d'un compte client. */
export const signUpSchema = z.object({
  name,
  phone,
  city: requiredText("Ville requise", 80),
  email: requiredEmail,
  password,
});

/** Connexion d'un client. */
export const signInSchema = z.object({
  email: requiredEmail,
  password: z.string().min(1, "Mot de passe requis"),
});

/** Coordonnées enregistrées dans l'espace client. */
export const profileSchema = z.object({
  name,
  phone,
  city: requiredText("Ville requise", 80),
  address: optionalText(300),
});

export type FieldErrors = Partial<Record<string, string>>;

type ParseResult<T> = { data: T; errors: null } | { data: null; errors: FieldErrors };

/** Lit un formulaire HTML et le valide ; renvoie la première erreur de chaque champ. */
export function parseForm<T extends z.ZodObject<z.ZodRawShape>>(
  schema: T,
  form: HTMLFormElement | FormData,
): ParseResult<z.output<T>> {
  const data = form instanceof FormData ? form : new FormData(form);
  const raw: Record<string, string> = {};
  for (const key of Object.keys(schema.shape)) {
    const value = data.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data, errors: null };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return { data: null, errors };
}

/**
 * Extrait largeur / hauteur / profondeur d'un libellé comme
 * « L 320 × P 65 × H 240 cm » pour pré-remplir le formulaire sur-mesure.
 */
export function parseStandardDimensions(label: string): {
  width: string;
  height: string;
  depth: string;
} {
  const read = (letter: string) =>
    new RegExp(`\\b${letter}\\s*(\\d+(?:[.,]\\d+)?)`).exec(label)?.[1]?.replace(",", ".") ?? "";
  return { width: read("L"), height: read("H"), depth: read("P") };
}
