import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // During local development, send /api calls to the backend on port 8000.
    proxy: { "/api": "http://localhost:8000" },
  },
});
