// @ts-check
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// The app only ever runs on this machine. A fixed host and port keep agent
// configs (MCP) pointing at the right address, and strictPort stops the dev
// server from silently moving to another port.
export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  server: { host: "127.0.0.1", port: 4321 },
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
    server: { strictPort: true },
  },
});
