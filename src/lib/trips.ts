import { type Db, transaction } from "./db.ts";
import { distanceKm, type LatLng } from "./geo.ts";

export type Place = { label: string; lat: number; lng: number };

export type NewTrip = {
  origin: Place;
  destination: Place;
  departureAt: Date;
  seats: number;
  priceCents: number;
  notes: string;
};

export type Trip = {
  id: number;
  driverId: number;
  driverName: string;
  origin: Place;
  destination: Place;
  departureAt: string;
  seatsTotal: number;
  seatsLeft: number;
  priceCents: number;
  notes: string;
  status: "active" | "cancelled";
  distanceKm: number;
};

export type Passenger = { bookingId: number; name: string; seats: number };

export type Booking = {
  id: number;
  seats: number;
  status: "confirmed" | "cancelled";
  trip: Trip;
};

/** A rule a request broke, phrased for the person who made it. */
export class TripError extends Error {}

type TripRow = {
  id: number;
  driver_id: number;
  driver_name: string;
  origin_label: string;
  origin_lat: number;
  origin_lng: number;
  dest_label: string;
  dest_lat: number;
  dest_lng: number;
  departure_at: string;
  seats_total: number;
  seats_booked: number;
  price_cents: number;
  notes: string;
  status: "active" | "cancelled";
};

const TRIP_SELECT = `
  SELECT t.*, u.name AS driver_name,
    COALESCE((SELECT SUM(b.seats) FROM bookings b
              WHERE b.trip_id = t.id AND b.status = 'confirmed'), 0) AS seats_booked
  FROM trips t JOIN users u ON u.id = t.driver_id`;

function toTrip(row: TripRow): Trip {
  const origin = {
    label: row.origin_label,
    lat: row.origin_lat,
    lng: row.origin_lng,
  };
  const destination = {
    label: row.dest_label,
    lat: row.dest_lat,
    lng: row.dest_lng,
  };
  return {
    id: row.id,
    driverId: row.driver_id,
    driverName: row.driver_name,
    origin,
    destination,
    departureAt: row.departure_at,
    seatsTotal: row.seats_total,
    seatsLeft: Math.max(0, row.seats_total - row.seats_booked),
    priceCents: row.price_cents,
    notes: row.notes,
    status: row.status,
    distanceKm: distanceKm(origin, destination),
  };
}

export function createTrip(db: Db, driverId: number, trip: NewTrip): number {
  const row = db
    .prepare(
      `INSERT INTO trips (driver_id, origin_label, origin_lat, origin_lng,
         dest_label, dest_lat, dest_lng, departure_at, seats_total, price_cents, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    )
    .get(
      driverId,
      trip.origin.label,
      trip.origin.lat,
      trip.origin.lng,
      trip.destination.label,
      trip.destination.lat,
      trip.destination.lng,
      trip.departureAt.toISOString(),
      trip.seats,
      trip.priceCents,
      trip.notes,
    ) as { id: number };
  return row.id;
}

export function getTrip(db: Db, id: number): Trip | null {
  const row = db.prepare(`${TRIP_SELECT} WHERE t.id = ?`).get(id) as
    | TripRow
    | undefined;
  return row ? toTrip(row) : null;
}

export type TripSearch = {
  near?: LatLng;
  goingTo?: LatLng;
  radiusKm?: number;
  dayStart?: Date;
  dayEnd?: Date;
  minSeats?: number;
};

/** Upcoming active trips, soonest first, optionally near a pickup and/or drop-off point. */
export function searchTrips(
  db: Db,
  search: TripSearch = {},
  now: Date = new Date(),
): Trip[] {
  const from = search.dayStart && search.dayStart > now ? search.dayStart : now;
  const params: (string | number)[] = [from.toISOString()];
  let sql = `${TRIP_SELECT} WHERE t.status = 'active' AND t.departure_at > ?`;
  if (search.dayEnd) {
    sql += " AND t.departure_at < ?";
    params.push(search.dayEnd.toISOString());
  }
  sql += " ORDER BY t.departure_at LIMIT 500";
  const radius = search.radiusKm ?? 10;
  const minSeats = search.minSeats ?? 1;
  return (db.prepare(sql).all(...params) as TripRow[])
    .map(toTrip)
    .filter(
      (trip) =>
        trip.seatsLeft >= minSeats &&
        (!search.near || distanceKm(search.near, trip.origin) <= radius) &&
        (!search.goingTo ||
          distanceKm(search.goingTo, trip.destination) <= radius),
    );
}

export function listDriverTrips(db: Db, driverId: number): Trip[] {
  return (
    db
      .prepare(
        `${TRIP_SELECT} WHERE t.driver_id = ? ORDER BY t.departure_at DESC`,
      )
      .all(driverId) as TripRow[]
  ).map(toTrip);
}

export function listPassengers(db: Db, tripId: number): Passenger[] {
  return (
    db
      .prepare(
        `SELECT b.id AS bookingId, u.name, b.seats FROM bookings b
         JOIN users u ON u.id = b.rider_id
         WHERE b.trip_id = ? AND b.status = 'confirmed' ORDER BY b.created_at`,
      )
      .all(tripId) as Passenger[]
  ).map((p) => ({ ...p }));
}

export function listRiderBookings(db: Db, riderId: number): Booking[] {
  const rows = db
    .prepare(
      `SELECT id, trip_id, seats, status FROM bookings
       WHERE rider_id = ? ORDER BY created_at DESC`,
    )
    .all(riderId) as {
    id: number;
    trip_id: number;
    seats: number;
    status: Booking["status"];
  }[];
  return rows.flatMap((row) => {
    const trip = getTrip(db, row.trip_id);
    return trip
      ? [{ id: row.id, seats: row.seats, status: row.status, trip }]
      : [];
  });
}

/** The rider's live booking on a trip, if any. */
export function findBooking(
  db: Db,
  tripId: number,
  riderId: number,
): { id: number; seats: number } | null {
  const row = db
    .prepare(
      "SELECT id, seats FROM bookings WHERE trip_id = ? AND rider_id = ? AND status = 'confirmed'",
    )
    .get(tripId, riderId) as { id: number; seats: number } | undefined;
  return row ? { ...row } : null;
}

export function bookSeats(
  db: Db,
  tripId: number,
  riderId: number,
  seats: number,
  now: Date = new Date(),
): number {
  if (!Number.isInteger(seats) || seats < 1) {
    throw new TripError("Choose at least one seat.");
  }
  // One transaction, so two riders can't both take the last seat.
  return transaction(db, () => {
    const trip = getTrip(db, tripId);
    if (!trip) throw new TripError("This trip no longer exists.");
    if (trip.status !== "active")
      throw new TripError("This trip was cancelled.");
    if (new Date(trip.departureAt) <= now) {
      throw new TripError("This trip has already departed.");
    }
    if (trip.driverId === riderId) {
      throw new TripError("You can't book a seat on your own trip.");
    }
    if (findBooking(db, tripId, riderId)) {
      throw new TripError("You already have a booking on this trip.");
    }
    if (seats > trip.seatsLeft) {
      throw new TripError(
        trip.seatsLeft === 0
          ? "This trip is full."
          : `Only ${trip.seatsLeft} seat${trip.seatsLeft === 1 ? "" : "s"} left.`,
      );
    }
    const row = db
      .prepare(
        "INSERT INTO bookings (trip_id, rider_id, seats) VALUES (?, ?, ?) RETURNING id",
      )
      .get(tripId, riderId, seats) as { id: number };
    return row.id;
  });
}

export function cancelBooking(
  db: Db,
  bookingId: number,
  riderId: number,
): void {
  const result = db
    .prepare(
      "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND rider_id = ? AND status = 'confirmed'",
    )
    .run(bookingId, riderId);
  if (result.changes === 0) throw new TripError("Booking not found.");
}

export function cancelTrip(db: Db, tripId: number, driverId: number): void {
  transaction(db, () => {
    const result = db
      .prepare(
        "UPDATE trips SET status = 'cancelled' WHERE id = ? AND driver_id = ? AND status = 'active'",
      )
      .run(tripId, driverId);
    if (result.changes === 0) throw new TripError("Trip not found.");
    db.prepare(
      "UPDATE bookings SET status = 'cancelled' WHERE trip_id = ? AND status = 'confirmed'",
    ).run(tripId);
  });
}

/** Average car emissions avoided per passenger-kilometre shared (kg CO2). */
export const CO2_KG_PER_SHARED_KM = 0.12;

export type Impact = {
  rides: number;
  seatsShared: number;
  sharedKm: number;
  co2Kg: number;
};

/** Seats taken on rides that weren't cancelled, overall or for one user (as driver or rider). */
export function impactStats(db: Db, userId?: number): Impact {
  const rows = db
    .prepare(
      `SELECT t.id, t.origin_lat, t.origin_lng, t.dest_lat, t.dest_lng, b.seats
       FROM bookings b JOIN trips t ON t.id = b.trip_id
       WHERE b.status = 'confirmed' AND t.status = 'active'
         AND (? IS NULL OR t.driver_id = ? OR b.rider_id = ?)`,
    )
    .all(userId ?? null, userId ?? null, userId ?? null) as {
    id: number;
    origin_lat: number;
    origin_lng: number;
    dest_lat: number;
    dest_lng: number;
    seats: number;
  }[];
  const rides = new Set<number>();
  let seatsShared = 0;
  let sharedKm = 0;
  for (const r of rows) {
    rides.add(r.id);
    seatsShared += r.seats;
    sharedKm +=
      r.seats *
      distanceKm(
        { lat: r.origin_lat, lng: r.origin_lng },
        { lat: r.dest_lat, lng: r.dest_lng },
      );
  }
  return {
    rides: rides.size,
    seatsShared,
    sharedKm,
    co2Kg: sharedKm * CO2_KG_PER_SHARED_KM,
  };
}
