import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseTripSearch } from "../search-params.ts";

describe("parseTripSearch", () => {
  it("reads places, filters and the rider's local day", () => {
    const r = parseTripSearch({
      fromLabel: "CP",
      fromLat: "28.63",
      fromLng: "77.21",
      date: "2026-06-02",
      tz: "-330",
      seats: "2",
      radius: "5",
    });
    assert.deepEqual(r.from, { label: "CP", lat: 28.63, lng: 77.21 });
    assert.equal(r.to, null);
    assert.equal(r.search.minSeats, 2);
    assert.equal(r.search.radiusKm, 5);
    // Midnight in IST (UTC+5:30) is 18:30 UTC the day before.
    assert.equal(r.search.dayStart?.toISOString(), "2026-06-01T18:30:00.000Z");
    assert.equal(r.search.dayEnd?.toISOString(), "2026-06-02T18:30:00.000Z");
  });

  it("ignores malformed input", () => {
    const r = parseTripSearch({
      fromLat: "999",
      fromLng: "1",
      seats: "abc",
      radius: "7",
      date: "tomorrow",
      tz: "x",
    });
    assert.equal(r.from, null);
    assert.equal(r.seats, 1);
    assert.equal(r.radius, 10);
    assert.equal(r.search.dayStart, undefined);
  });
});
