// Fills the local database with the demo accounts and rides from src/lib/demo.ts.
// Usage: npm run seed            (only if the database is empty)
//        npm run seed -- --reset (wipe all data first; demo rides restart from today)
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { openDatabase } from "../src/lib/db.ts";
import { DEMO_PASSWORD, DEMO_USERS, seedDemoData } from "../src/lib/demo.ts";

const path = process.env.DATABASE_PATH
  ? resolve(process.env.DATABASE_PATH)
  : join(process.cwd(), "data", "eco-ride.db");
mkdirSync(dirname(path), { recursive: true });
const db = openDatabase(path);

if (process.argv.includes("--reset")) {
  db.exec(
    "DELETE FROM bookings; DELETE FROM trips; DELETE FROM sessions; DELETE FROM users;",
  );
}
if (await seedDemoData(db)) {
  console.log(`Seeded ${path}. Demo accounts (password "${DEMO_PASSWORD}"):`);
  for (const u of DEMO_USERS) console.log(`  ${u.email}  ${u.role}`);
} else {
  console.log(`${path} already has data. Use --reset to start over.`);
}
