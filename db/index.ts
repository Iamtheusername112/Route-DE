import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { getEnv } from "../lib/env";
import * as schema from "./schema";

export type Database = ReturnType<typeof drizzle<typeof schema>>;

let database: Database | undefined;

export function getDb(): Database {
  if (!database) {
    database = drizzle(neon(getEnv().DATABASE_URL), { schema });
  }
  return database;
}
