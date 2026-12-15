import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NORD THINGS — Kitchen & Café",
    short_name: "NORD THINGS",
    description:
      "Luxury restaurant & specialty café blending Nordic minimalism, open-fire gastronomy, artisan coffee, and modern Indian, Pan-Asian & European cuisine.",
    start_url: "/",
    display: "standalone",
    background_color: "#070606",
    theme_color: "#D4A857",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
