import type { Metadata, Viewport } from "next";
import { Geist_Mono, Hanken_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { SuiviPointeur } from "@/components/signature/SuiviPointeur";
import { APP, THEME } from "@/core/constants";
import "./globals.css";

// Polices de la DA (§ 4), servies par l'app : disponibles hors ligne une fois mises en cache.
const texte = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--nf-texte" });
const chiffre = Geist_Mono({ subsets: ["latin", "latin-ext"], variable: "--nf-chiffre" });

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
  themeColor: THEME.FOND,
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`h-full ${texte.variable} ${chiffre.variable}`} suppressHydrationWarning>
      <body className="fond flex min-h-full flex-col">
        <ThemeProvider attribute="class" forcedTheme="dark" disableTransitionOnChange>
          {children}
          <Toaster position="top-center" />
          <ServiceWorkerRegister />
          <InstallPrompt />
          <SuiviPointeur />
        </ThemeProvider>
      </body>
    </html>
  );
}
