import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Training Line",
    short_name: "Training Line",
    description: "Your 13-week BED Java + FED React training as one metro line.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f1ea",
    theme_color: "#f4f1ea",
    // bump v when the icon changes, so installed apps fetch the new one
    icons: [
      { src: "/icon/192?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/512?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
