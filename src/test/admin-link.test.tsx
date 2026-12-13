import type { ReactNode } from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminForbidden } from "@/components/admin/admin-gate";
import { useAdminAuth, useShowAdminLink } from "@/lib/admin-auth";
import { AccountProvider } from "@/store/account";

type FakeSession = { user: { id: string; email: string; user_metadata: object } } | null;

const fake = vi.hoisted(() => ({
  session: null as unknown,
  rpc: vi.fn(),
  notify: (_event: string, _session: unknown) => {},
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabaseConfigProblem: null,
  supabase: {
    rpc: fake.rpc,
    auth: {
      getSession: async () => ({ data: { session: fake.session } }),
      onAuthStateChange: (callback: typeof fake.notify) => {
        fake.notify = callback;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
  },
}));

const sessionOf = (id: string): FakeSession => ({
  user: { id, email: `${id}@exemple.com`, user_metadata: {} },
});

async function renderAccess() {
  const view = renderHook(() => ({ show: useShowAdminLink(), status: useAdminAuth().status }), {
    wrapper: AccountProvider,
  });
  await act(async () => {});
  return view.result;
}

describe("lien vers le dashboard", () => {
  beforeEach(() => {
    fake.session = null;
    fake.rpc.mockReset();
  });

  it("reste caché pour un visiteur, sans interroger la base", async () => {
    const result = await renderAccess();
    expect(result.current).toEqual({ show: false, status: "signed-out" });
    expect(fake.rpc).not.toHaveBeenCalled();
  });

  it("reste caché pour un client connecté", async () => {
    fake.session = sessionOf("client");
    fake.rpc.mockResolvedValue({ data: false, error: null });
    expect((await renderAccess()).current).toEqual({ show: false, status: "forbidden" });
  });

  it("reste caché si la vérification échoue", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    fake.session = sessionOf("admin");
    fake.rpc.mockResolvedValue({ data: null, error: { message: "réseau" } });
    expect((await renderAccess()).current.show).toBe(false);
  });

  it("apparaît pour un admin et disparaît dès que le compte change", async () => {
    fake.session = sessionOf("admin");
    fake.rpc.mockResolvedValue({ data: true, error: null });
    const result = await renderAccess();
    expect(result.current).toEqual({ show: true, status: "admin" });

    fake.rpc.mockReturnValue(new Promise(() => {}));
    act(() => fake.notify("SIGNED_IN", sessionOf("client")));
    expect(result.current).toEqual({ show: false, status: "loading" });

    act(() => fake.notify("SIGNED_OUT", null));
    expect(result.current).toEqual({ show: false, status: "signed-out" });
  });

  it("n'affiche aucun détail technique à un client refusé", () => {
    render(<AdminForbidden email="client@exemple.com" onSignOut={() => {}} />);
    expect(screen.getByText("client@exemple.com")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/admin_users|supabase/i);
  });
});
