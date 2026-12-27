import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const config = defineConfig({
  plugins: [react()],

  resolve: {
    dedupe: ["react", "react-dom"],
  },
});

export default config;