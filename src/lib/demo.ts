import type { Db } from "./db.ts";
import { bookSeats, createTrip } from "./trips.ts";
import { createUser } from "./users.ts";

// Demo-only accounts, shown on the sign-in page so visitors can try the app.
// Turn them off with ECO_RIDE_DEMO=off before running anywhere real.
export const DEMO_PASSWORD = "ecoride123";
export const DEMO_USERS = [
  {
    name: "Asha Verma",
    email: "asha@demo.ecoride.test",
    role: "Driver with upcoming rides",
  },
  {
    name: "Ravi Kumar",
    email: "ravi@demo.ecoride.test",
    role: "Rider with a booking",
  },
  {
    name: "Meera Iyer",
    email: "meera@demo.ecoride.test",
    role: "Driver offering a free ride",
  },
] as const;

export function demoEnabled(): boolean {
  return process.env.ECO_RIDE_DEMO !== "off";
}

const PLACES = {
  cp: { label: "Connaught Place, New Delhi", lat: 28.6315, lng: 77.2167 },
  cyber: { label: "Cyber City, Gurugram", lat: 28.495, lng: 77.0895 },
  noida: { label: "Sector 18, Noida", lat: 28.5708, lng: 77.3261 },
  airport: {
    label: "IGI Airport Terminal 3, New Delhi",
    lat: 28.5562,
    lng: 77.0889,
  },
  hauzkhas: {
    label: "Hauz Khas Village, New Delhi",
    lat: 28.5535,
    lng: 77.1942,
  },
};

function isEmpty(db: Db): boolean {
  return (
    (db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }).n ===
    0
  );
}

/** Adds the demo accounts and a few upcoming rides, if the database has no users yet. */
export async function seedDemoData(
  db: Db,
  now: Date = new Date(),
): Promise<boolean> {
  if (!isEmpty(db)) return false;
  const [asha, ravi, meera] = await Promise.all(
    DEMO_USERS.map(({ name, email }) =>
      createUser(db, { name, email, password: DEMO_PASSWORD }),
    ),
  );
  const at = (days: number, hour: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  const commute = createTrip(db, asha.id, {
    origin: PLACES.cp,
    destination: PLACES.cyber,
    departureAt: at(1, 9),
    seats: 3,
    priceCents: 12000,
    notes: "Daily office commute. AC hatchback, small bags only.",
  });
  createTrip(db, asha.id, {
    origin: PLACES.cyber,
    destination: PLACES.cp,
    departureAt: at(1, 18),
    seats: 3,
    priceCents: 12000,
    notes: "Return trip.",
  });
  createTrip(db, ravi.id, {
    origin: PLACES.noida,
    destination: PLACES.airport,
    departureAt: at(2, 6),
    seats: 2,
    priceCents: 35000,
    notes: "Room for two suitcases.",
  });
  createTrip(db, meera.id, {
    origin: PLACES.hauzkhas,
    destination: PLACES.noida,
    departureAt: at(3, 10),
    seats: 4,
    priceCents: 0,
    notes: "Free ride, just good company.",
  });
  bookSeats(db, commute, ravi.id, 1, now);
  return true;
}
