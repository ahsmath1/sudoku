import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Chemins relatifs : fonctionne à la racine d'un domaine comme dans https://compte.github.io/depot/
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, target: "es2020" },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false, // l'enregistrement est fait dans src/pwa.js
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        id: "sudoku-retors",
        name: "Sudoku Retors",
        short_name: "Sudoku",
        description: "Grilles de Sudoku 9×9 symétriques de niveau Retors, jouables hors ligne.",
        lang: "fr",
        display: "standalone",
        start_url: "./",
        scope: "./",
        background_color: "#12222b",
        theme_color: "#12222b",
        categories: ["games", "puzzle"],
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,webmanifest}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
