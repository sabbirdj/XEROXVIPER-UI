import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "xeroxviper.tech — Interactive UI Showcase",
    short_name: "xeroxviper",
    description:
      "Interactive dark glass and bento UI showcase powered by a fast, edge-cached Vercel backend.",
    start_url: "/",
    display: "standalone",
    background_color: "#06080f",
    theme_color: "#06080f",
    icons: [
      {
        src: "/icon",
        sizes: "64x64",
        type: "image/png",
      },
    ],
  };
}
