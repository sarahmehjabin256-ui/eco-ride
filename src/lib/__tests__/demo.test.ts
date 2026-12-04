import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEMO_PASSWORD, DEMO_USERS, seedDemoData } from "../demo.ts";
import { searchTrips } from "../trips.ts";
import { authenticate } from "../users.ts";
import { NOW, testDb } from "./helpers.ts";

describe("demo data", () => {
  it("seeds working demo logins and upcoming rides once", async () => {
    const db = testDb();
    assert.equal(await seedDemoData(db, NOW), true);
    for (const u of DEMO_USERS) {
      assert.ok(await authenticate(db, u.email, DEMO_PASSWORD), u.email);
    }
    assert.equal(searchTrips(db, {}, NOW).length, 4);
    assert.equal(await seedDemoData(db, NOW), false, "never seeds twice");
  });
});
