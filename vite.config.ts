import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: "serve",
  },
  // 8.2b : le navigateur ne connaît qu'UNE adresse, celle du front. Tout /api part au backend, sans le préfixe.
  // Même site = le cookie de session marche tout seul, sans CORS. En production, l'hébergeur fera la même chose.
  server: {
    proxy: {
      "/api": { target: "http://localhost:3000", rewrite: (path) => path.replace(/^\/api/, "") },
    },
  },
  plugins: [
    // AVANT react() : il lit src/routes/ et génère src/routeTree.gen.ts (l'arbre des routes typé).
    tanstackRouter({ target: "react", autoCodeSplitting: true, quoteStyle: "double" }),
    react(),
  ],
});