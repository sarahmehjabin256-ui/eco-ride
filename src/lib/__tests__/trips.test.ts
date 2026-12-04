import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bookSeats,
  cancelBooking,
  cancelTrip,
  createTrip,
  getTrip,
  impactStats,
  listPassengers,
  listRiderBookings,
  searchTrips,
  TripError,
} from "../trips.ts";
import {
  addUser,
  DELHI,
  GURGAON,
  hoursFromNow,
  NOIDA,
  NOW,
  testDb,
} from "./helpers.ts";

function setup(seats = 3) {
  const db = testDb();
  const driver = addUser(db, "Driver");
  const rider = addUser(db, "Rider");
  const tripId = createTrip(db, driver, {
    origin: DELHI,
    destination: GURGAON,
    departureAt: hoursFromNow(2),
    seats,
    priceCents: 15000,
    notes: "AC car",
  });
  return { db, driver, rider, tripId };
}

describe("trips", () => {
  it("creates a trip and reports its distance and seats", () => {
    const { db, tripId, driver } = setup();
    const trip = getTrip(db, tripId);
    assert.ok(trip);
    assert.equal(trip.driverId, driver);
    assert.equal(trip.seatsLeft, 3);
    assert.equal(trip.priceCents, 15000);
    assert.ok(
      trip.distanceKm > 15 && trip.distanceKm < 25,
      `got ${trip.distanceKm}`,
    );
  });

  it("searches upcoming trips by pickup, drop-off and day", () => {
    const { db, driver } = setup();
    createTrip(db, driver, {
      origin: NOIDA,
      destination: DELHI,
      departureAt: hoursFromNow(30),
      seats: 2,
      priceCents: 0,
      notes: "",
    });
    createTrip(db, driver, {
      origin: DELHI,
      destination: NOIDA,
      departureAt: hoursFromNow(-1),
      seats: 2,
      priceCents: 0,
      notes: "",
    });
    assert.equal(searchTrips(db, {}, NOW).length, 2, "past trips are hidden");
    assert.equal(searchTrips(db, { near: DELHI, radiusKm: 5 }, NOW).length, 1);
    assert.equal(
      searchTrips(db, { goingTo: DELHI, radiusKm: 5 }, NOW).length,
      1,
    );
    assert.equal(
      searchTrips(db, { near: DELHI, goingTo: NOIDA, radiusKm: 5 }, NOW).length,
      0,
    );
    assert.equal(
      searchTrips(
        db,
        { dayStart: hoursFromNow(24), dayEnd: hoursFromNow(48) },
        NOW,
      ).length,
      1,
    );
    assert.equal(searchTrips(db, { minSeats: 3 }, NOW).length, 1);
  });
});

describe("bookings", () => {
  it("books seats and reduces availability", () => {
    const { db, rider, tripId } = setup();
    bookSeats(db, tripId, rider, 2, NOW);
    assert.equal(getTrip(db, tripId)?.seatsLeft, 1);
    assert.deepEqual(
      listPassengers(db, tripId).map((p) => [p.name, p.seats]),
      [["Rider", 2]],
    );
    assert.equal(listRiderBookings(db, rider)[0].trip.id, tripId);
  });

  it("never overbooks", () => {
    const { db, rider, tripId } = setup(2);
    const other = addUser(db, "Other");
    bookSeats(db, tripId, rider, 2, NOW);
    assert.throws(() => bookSeats(db, tripId, other, 1, NOW), /full/);
    assert.equal(getTrip(db, tripId)?.seatsLeft, 0);
    assert.equal(searchTrips(db, {}, NOW).length, 0, "full trips leave search");
  });

  it("enforces booking rules", () => {
    const { db, driver, rider, tripId } = setup(3);
    assert.throws(() => bookSeats(db, tripId, driver, 1, NOW), /own trip/);
    assert.throws(() => bookSeats(db, tripId, rider, 0, NOW), TripError);
    assert.throws(
      () => bookSeats(db, tripId, rider, 4, NOW),
      /Only 3 seats left/,
    );
    assert.throws(
      () => bookSeats(db, tripId, rider, 1, hoursFromNow(3)),
      /departed/,
    );
    assert.throws(() => bookSeats(db, 9999, rider, 1, NOW), /no longer exists/);
    bookSeats(db, tripId, rider, 1, NOW);
    assert.throws(
      () => bookSeats(db, tripId, rider, 1, NOW),
      /already have a booking/,
    );
  });

  it("frees seats when a rider cancels, and only the rider can cancel", () => {
    const { db, driver, rider, tripId } = setup(2);
    const bookingId = bookSeats(db, tripId, rider, 2, NOW);
    assert.throws(() => cancelBooking(db, bookingId, driver), /not found/);
    cancelBooking(db, bookingId, rider);
    assert.equal(getTrip(db, tripId)?.seatsLeft, 2);
    assert.throws(() => cancelBooking(db, bookingId, rider), /not found/);
    bookSeats(db, tripId, rider, 1, NOW); // can rebook after cancelling
  });

  it("cancelling a trip cancels its bookings; only the driver can", () => {
    const { db, driver, rider, tripId } = setup();
    bookSeats(db, tripId, rider, 1, NOW);
    assert.throws(() => cancelTrip(db, tripId, rider), /not found/);
    cancelTrip(db, tripId, driver);
    assert.equal(getTrip(db, tripId)?.status, "cancelled");
    assert.equal(listRiderBookings(db, rider)[0].status, "cancelled");
    assert.throws(() => bookSeats(db, tripId, rider, 1, NOW), /cancelled/);
    assert.equal(searchTrips(db, {}, NOW).length, 0);
  });
});

describe("impactStats", () => {
  it("counts seats and kilometres shared on live bookings", () => {
    const { db, driver, rider, tripId } = setup();
    assert.equal(impactStats(db).seatsShared, 0);
    bookSeats(db, tripId, rider, 2, NOW);
    const all = impactStats(db);
    const km = getTrip(db, tripId)?.distanceKm ?? 0;
    assert.equal(all.rides, 1);
    assert.equal(all.seatsShared, 2);
    assert.ok(Math.abs(all.sharedKm - 2 * km) < 1e-9);
    assert.ok(all.co2Kg > 0);
    assert.equal(impactStats(db, driver).seatsShared, 2);
    assert.equal(impactStats(db, rider).seatsShared, 2);
    assert.equal(impactStats(db, addUser(db)).seatsShared, 0);
    cancelTrip(db, tripId, driver);
    assert.equal(impactStats(db).seatsShared, 0);
  });
});
