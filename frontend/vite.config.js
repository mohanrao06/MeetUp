import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: Object.fromEntries(
        ["index", "auth", "home", "history", "settings", "call"].map((name) => [
          name,
          fileURLToPath(new URL("./" + name + ".html", import.meta.url)),
        ]),
      ),
    },
  },
});
