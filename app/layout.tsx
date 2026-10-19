import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Semi_Condensed, Big_Shoulders } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { APP, THEME } from "@/core/constants";
import "./globals.css";

// Polices de la DA (§ 4), servies par l'app : disponibles hors ligne une fois mises en cache.
const affichage = Big_Shoulders({ subsets: ["latin", "latin-ext"], weight: "variable", axes: ["opsz"], variable: "--nf-affichage" });
const texte = Barlow({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--nf-texte" });
const serre = Barlow_Semi_Condensed({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], variable: "--nf-serre" });

export const metadata: Metadata = {
  applicationName: APP.NAME,
  title: { default: APP.NAME, template: `%s · ${APP.NAME}` },
  description: APP.TAGLINE,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: APP.SHORT_NAME },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: THEME.SOL,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`h-full ${affichage.variable} ${texte.variable} ${serre.variable}`} suppressHydrationWarning>
      <body className="sol flex min-h-full flex-col">
        <ThemeProvider attribute="class" forcedTheme="dark" disableTransitionOnChange>
          {children}
          <Toaster position="top-center" />
          <ServiceWorkerRegister />
          <InstallPrompt />
        </ThemeProvider>
      </body>
    </html>
  );
}
