import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { securityHeaders } from "./security-headers.ts";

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
  // 8.4 : « npm run preview » sert la version construite, avec les en-têtes de la production. Il reprend le proxy ci-dessus.
  // Pas en développement : pour recharger à chaud, Vite ajoute des scripts dans la page, et la CSP les bloquerait.
  preview: { port: 5173, strictPort: true, headers: securityHeaders },
  // 8.4 : sinon, Vite recopie les petites polices DANS le CSS (« data: »), et la CSP les refuse. Un fichier reste un fichier.
  build: { assetsInlineLimit: 0 },
  plugins: [
    // AVANT react() : il lit src/routes/ et génère src/routeTree.gen.ts (l'arbre des routes typé).
    tanstackRouter({ target: "react", autoCodeSplitting: true, quoteStyle: "double" }),
    react(),
  ],
});