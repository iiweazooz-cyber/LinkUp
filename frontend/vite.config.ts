import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  // npm run dev and npm run preview send /api to the LinkUp server (backend: npm run dev, port 3000)
  server: {
    proxy: { "/api": "http://localhost:3000" },
  },
});
