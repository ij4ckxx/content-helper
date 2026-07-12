import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({ test: { environment: "jsdom", globals: true, exclude: ["test/e2e/**", "node_modules/**"] }, resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } } });
