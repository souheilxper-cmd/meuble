import { describe, expect, it } from "vitest";
import { configProblem } from "@/lib/supabase";

describe("configuration Supabase", () => {
  it("signale les valeurs d'exemple de .env.example", () => {
    expect(configProblem("https://votre-projet.supabase.co", "votre-cle-anon-publique")).toMatch(
      /valeurs d'exemple/,
    );
  });

  it("signale une adresse invalide", () => {
    expect(configProblem("yocfktenqwzpegejfhfp.supabase.co", "sb_publishable_x")).toMatch(
      /pas une adresse valide/,
    );
  });

  it("accepte une vraie configuration, et l'absence de configuration (mode démo)", () => {
    expect(
      configProblem("https://yocfktenqwzpegejfhfp.supabase.co/", "sb_publishable_x"),
    ).toBeNull();
    expect(configProblem(undefined, undefined)).toBeNull();
  });
});
