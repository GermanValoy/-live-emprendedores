import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { asegurarQueNoEsProduccion } from "./tests/helpers/entorno-prueba";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
asegurarQueNoEsProduccion(process.env);

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["tests/integracion/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
});
