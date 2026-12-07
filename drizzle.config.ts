import { loadEnvFile } from "node:process";
import { defineConfig } from "drizzle-kit";

try {
  loadEnvFile(".env.local");
} catch {
  // .env.local is created locally and is not required for typecheck.
}

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error("DATABASE_URL must be set");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
});
