import type { Viewport } from "next";
import { Anek_Latin } from "next/font/google";

const anek = Anek_Latin({ variable: "--font-anek", subsets: ["latin"] });

// The band at the top is the same colour by day and night.
export const viewport: Viewport = { themeColor: "#10295c" };

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div data-world="signage" className={`${anek.variable} flex min-h-dvh shrink-0 flex-col bg-surface text-ink`}>
      {children}
    </div>
  );
}
