import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Bondady",
        short_name: "Bondady",
        lang: "es",
        start_url: "/",
        display: "standalone",
        theme_color: "#24483E",
        background_color: "#24483E",
        icons: [
          { src: "/branding/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/branding/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/branding/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,jpg,webp,svg,ico}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api(?:\/|$)/, /\.(?:pdf|html)(?:\?|$)/i],
      },
    }),
  ],
});
