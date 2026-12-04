import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_ITERATIONS,
  hashPassword,
  needsRehash,
  verifyPassword,
} from "../password.ts";

describe("password hashing (PBKDF2-HMAC-SHA256)", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const stored = await hashPassword("correct horse 1", 1000);
    assert.equal(await verifyPassword("correct horse 1", stored), true);
    assert.equal(await verifyPassword("correct horse 2", stored), false);
    assert.equal(await verifyPassword("", stored), false);
  });

  it("never stores the password and salts every hash", async () => {
    const a = await hashPassword("secret123", 1000);
    const b = await hashPassword("secret123", 1000);
    assert.notEqual(a, b);
    assert.ok(!a.includes("secret123"));
    assert.match(a, /^pbkdf2_sha256\$1000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
  });

  it("uses the full iteration count by default", async () => {
    const stored = await hashPassword("secret123");
    assert.equal(stored.split("$")[1], String(DEFAULT_ITERATIONS));
    assert.equal(needsRehash(stored), false);
  });

  it("flags weaker hashes for rehash", async () => {
    assert.equal(needsRehash(await hashPassword("x1", 1000)), true);
  });

  it("rejects malformed stored hashes instead of throwing", async () => {
    for (const bad of [
      "",
      "plain",
      "md5$1$a$b",
      "pbkdf2_sha256$abc$a$b",
      "pbkdf2_sha256$1000$c2FsdA==$c2hvcnQ=",
    ]) {
      assert.equal(await verifyPassword("anything", bad), false);
    }
  });
});
