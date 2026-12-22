import { defineConfig } from "vitest/config";
import { glbBinaryPlugin } from "./vite.config.ts";

export default defineConfig({
  plugins: [glbBinaryPlugin()],
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    globals: false,
  },
});
