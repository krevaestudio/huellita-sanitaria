import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fraunces } from "next/font/google";
import { t } from "@/lib/i18n";

// The italic font of the dedication quote (v4 keeps it there only). Loaded only for the landing, so the rest of the app keeps its fonts.
const accent = Fraunces({ subsets: ["latin"], style: "italic", weight: "500", variable: "--font-accent", display: "swap" });

export const metadata: Metadata = {
  title: t.landing.metaTitle,
  description: t.landing.metaDescription,
};

export default function LandingLayout({ children }: { children: ReactNode }) {
  return <div className={`${accent.variable} landing flex-1`}>{children}</div>;
}
