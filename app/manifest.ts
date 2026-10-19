import type { MetadataRoute } from "next";
import { APP } from "@/core/constants";

// Icones et couleurs definitives avec la DA (phase 1, forge-logo).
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
    theme_color: "#141414",
    background_color: "#141414",
    categories: ["health", "fitness", "lifestyle"],
    lang: "fr",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
