import { openDatabase } from "../db.ts";

export function testDb() {
  return openDatabase(":memory:");
}

let counter = 0;
export function addUser(db: ReturnType<typeof testDb>, name = "User") {
  counter += 1;
  const row = db
    .prepare(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, 'x') RETURNING id",
    )
    .get(name, `user${counter}@example.com`) as { id: number };
  return row.id;
}

export const NOW = new Date("2026-06-01T08:00:00Z");
export const hoursFromNow = (h: number) =>
  new Date(NOW.getTime() + h * 3600_000);

export const DELHI = {
  label: "Connaught Place, New Delhi",
  lat: 28.6315,
  lng: 77.2167,
};
export const GURGAON = {
  label: "Cyber City, Gurugram",
  lat: 28.495,
  lng: 77.0895,
};
export const NOIDA = { label: "Sector 18, Noida", lat: 28.5708, lng: 77.3261 };
