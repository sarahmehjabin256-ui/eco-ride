import "server-only";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { io } from "next/cache";
import { type Db, openDatabase } from "./db.ts";
import { demoEnabled, seedDemoData } from "./demo.ts";

const globalForDb = globalThis as unknown as {
  ecoRideDb?: Db;
  ecoRideSeed?: Promise<unknown>;
};

/** The app's single database connection, reused across hot reloads. */
export function getDb(): Db {
  if (!globalForDb.ecoRideDb) {
    // Serverless hosts (Vercel) only allow writes under /tmp, which is wiped
    // between cold starts: fine for the demo, not for real data.
    const path = process.env.DATABASE_PATH
      ? resolve(/*turbopackIgnore: true*/ process.env.DATABASE_PATH)
      : process.env.VERCEL
        ? join(tmpdir(), "eco-ride.db")
        : join(process.cwd(), "data", "eco-ride.db");
    mkdirSync(dirname(path), { recursive: true });
    globalForDb.ecoRideDb = openDatabase(path);
    if (demoEnabled()) {
      globalForDb.ecoRideSeed = seedDemoData(globalForDb.ecoRideDb).catch(
        (error) => console.error("Could not add demo data:", error),
      );
    }
  }
  return globalForDb.ecoRideDb;
}

/**
 * The database for a Server Component read. node:sqlite is synchronous, so
 * io() first tells Cache Components to keep the result out of the static
 * shell and read it fresh for each request.
 */
export async function readDb(): Promise<Db> {
  await io();
  const db = getDb();
  await globalForDb.ecoRideSeed; // first visit: wait for the demo data
  return db;
}
