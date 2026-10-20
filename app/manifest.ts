import type { MetadataRoute } from "next";
import { APP, THEME } from "@/core/constants";

// Emblème retenu par /da (design/embleme/concept-b.svg), décliné par forge-logo.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "halterego",
    name: APP.NAME,
    short_name: APP.SHORT_NAME,
    description: APP.TAGLINE,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    theme_color: THEME.FOND,
    background_color: THEME.FOND,
    categories: ["health", "fitness", "lifestyle"],
    lang: "fr",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
