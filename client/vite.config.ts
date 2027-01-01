import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      "/booth": "http://localhost:2567",
      "/health": "http://localhost:2567",
    },
  },
});
