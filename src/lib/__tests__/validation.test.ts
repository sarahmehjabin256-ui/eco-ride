import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseLogin,
  parseSignup,
  parseTrip,
  safeRedirectPath,
} from "../validation.ts";
import { DELHI, GURGAON, NOW } from "./helpers.ts";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
};

describe("signup validation", () => {
  const good = {
    name: " Asha ",
    email: "Asha@Example.com",
    password: "ride2work",
    confirm: "ride2work",
  };
  it("accepts and normalizes valid input", () => {
    assert.deepEqual(parseSignup(form(good)), {
      ok: true,
      data: { name: "Asha", email: "asha@example.com", password: "ride2work" },
    });
  });
  it("reports each bad field", () => {
    const result = parseSignup(
      form({ name: "A", email: "nope", password: "short", confirm: "x" }),
    );
    assert.equal(result.ok, false);
    if (!result.ok)
      assert.deepEqual(Object.keys(result.errors).sort(), [
        "confirm",
        "email",
        "name",
        "password",
      ]);
  });
  it("requires letters and digits", () => {
    const result = parseSignup(
      form({ ...good, password: "onlyletters", confirm: "onlyletters" }),
    );
    assert.equal(result.ok, false);
  });
});

describe("login validation", () => {
  it("needs both fields", () => {
    assert.equal(parseLogin(form({ email: "a@b.co" })).ok, false);
    assert.equal(parseLogin(form({ email: "a@b.co", password: "x" })).ok, true);
  });
});

describe("trip validation", () => {
  const good = {
    originLabel: DELHI.label,
    originLat: String(DELHI.lat),
    originLng: String(DELHI.lng),
    destLabel: GURGAON.label,
    destLat: String(GURGAON.lat),
    destLng: String(GURGAON.lng),
    departureAt: new Date(NOW.getTime() + 3600_000).toISOString(),
    seats: "3",
    price: "149.50",
    notes: "",
  };
  it("accepts a valid trip and converts price to cents", () => {
    const result = parseTrip(form(good), NOW);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.priceCents, 14950);
      assert.equal(result.data.seats, 3);
    }
  });
  it("rejects missing points, past times, bad seats and prices", () => {
    const result = parseTrip(
      form({
        ...good,
        originLat: "",
        departureAt: NOW.toISOString(),
        seats: "9",
        price: "-5",
      }),
      NOW,
    );
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.deepEqual(Object.keys(result.errors).sort(), [
        "departureAt",
        "origin",
        "price",
        "seats",
      ]);
    }
  });
  it("rejects out-of-range coordinates and identical endpoints", () => {
    assert.equal(parseTrip(form({ ...good, destLat: "123" }), NOW).ok, false);
    assert.equal(
      parseTrip(
        form({ ...good, destLat: good.originLat, destLng: good.originLng }),
        NOW,
      ).ok,
      false,
    );
  });
});

describe("safeRedirectPath", () => {
  it("keeps same-site paths and drops everything else", () => {
    assert.equal(safeRedirectPath("/trips/3"), "/trips/3");
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "trips",
      null,
    ]) {
      assert.equal(safeRedirectPath(bad), "/dashboard");
    }
  });
});
