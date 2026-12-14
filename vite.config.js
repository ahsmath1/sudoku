import { defineConfig } from "vite";

export default defineConfig({
  // Relative assets work both at the domain root and in a GitHub Pages project path.
  base: "./",
  build: { outDir: "../dist", emptyOutDir: true }
});
