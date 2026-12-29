import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: { port: 5199, strictPort: true },
  preview: { port: 5199, strictPort: true },
  build: {
    target: "es2022",
    sourcemap: false,
    assetsInlineLimit: 2048,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ["three"],
          motion: ["motion", "@react-spring/web", "animejs"],
          gsap: ["gsap", "lenis"],
        },
      },
    },
  },
});
