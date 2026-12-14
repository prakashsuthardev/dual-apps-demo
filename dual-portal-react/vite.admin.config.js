import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Admin portal: http://localhost:5174/
export default defineConfig({
  root: fileURLToPath(new URL("./src/admin", import.meta.url)),
  envDir: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    strictPort: true,
    host: "0.0.0.0",
  },
  build: {
    outDir: fileURLToPath(new URL("./dist/admin", import.meta.url)),
    emptyOutDir: true,
  },
});
