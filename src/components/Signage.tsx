import { Anek_Latin } from "next/font/google";
import type { ReactNode } from "react";

const anek = Anek_Latin({ variable: "--font-anek", subsets: ["latin"] });

/** The station-signage look of every page but the planner. Its tokens are in `globals.css`. */
export function Signage({ children }: { children: ReactNode }) {
  return (
    <div data-world="signage" className={`${anek.variable} flex min-h-dvh shrink-0 flex-col bg-surface text-ink`}>
      {children}
    </div>
  );
}
