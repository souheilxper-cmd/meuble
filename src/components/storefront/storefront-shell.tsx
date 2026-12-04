import type { ReactNode } from "react";
import { Header } from "./header";
import { Footer } from "./footer";

export function StorefrontShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip">
      <Header />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
