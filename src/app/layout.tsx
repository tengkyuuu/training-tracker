import type { Metadata, Viewport } from "next";
import "@fontsource-variable/overpass";
import "./globals.css";

export const metadata: Metadata = {
  title: "Training Line",
  description: "Daily route through the BED Java + FED React training",
  applicationName: "Training Line",
  appleWebApp: { capable: true, title: "Training Line", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="antialiased">
      <body className="min-h-dvh bg-paper text-ink">{children}</body>
    </html>
  );
}
