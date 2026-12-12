import type { Metadata, Viewport } from "next";
import { locale, t } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: t.appName,
  description: t.appDescription,
};

// Matches the light/dark `--background` tokens so the browser chrome blends in.
// `viewportFit: "cover"` exposes the iPhone safe-area insets used by the bottom tab bar.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={locale} className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
