import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  authenticate,
  createSession,
  createUser,
  deleteSession,
  EmailTakenError,
  getUserBySessionToken,
  SESSION_TTL_MS,
} from "../users.ts";
import { NOW, testDb } from "./helpers.ts";

describe("accounts", () => {
  it("signs up and logs in, case-insensitively by email", async () => {
    const db = testDb();
    const user = await createUser(db, {
      name: "Asha",
      email: "asha@example.com",
      password: "ride2work",
    });
    assert.deepEqual(
      await authenticate(db, "ASHA@example.com", "ride2work"),
      user,
    );
    assert.equal(
      await authenticate(db, "asha@example.com", "wrong-pass1"),
      null,
    );
    assert.equal(
      await authenticate(db, "nobody@example.com", "ride2work"),
      null,
    );
  });

  it("stores only a salted hash of the password", async () => {
    const db = testDb();
    await createUser(db, {
      name: "Asha",
      email: "a@example.com",
      password: "ride2work",
    });
    const { password_hash } = db
      .prepare("SELECT password_hash FROM users")
      .get() as { password_hash: string };
    assert.ok(password_hash.startsWith("pbkdf2_sha256$"));
    assert.ok(!password_hash.includes("ride2work"));
  });

  it("refuses a second account with the same email", async () => {
    const db = testDb();
    await createUser(db, {
      name: "A",
      email: "dup@example.com",
      password: "ride2work",
    });
    await assert.rejects(
      createUser(db, {
        name: "B",
        email: "DUP@example.com",
        password: "ride2work",
      }),
      EmailTakenError,
    );
  });
});

describe("sessions", () => {
  it("resolves a token to its user until it expires or is deleted", async () => {
    const db = testDb();
    const user = await createUser(db, {
      name: "Ravi",
      email: "r@example.com",
      password: "ride2work",
    });
    const { token } = createSession(db, user.id, NOW);
    assert.deepEqual(getUserBySessionToken(db, token, NOW), user);
    assert.equal(getUserBySessionToken(db, "forged-token", NOW), null);
    assert.equal(
      getUserBySessionToken(
        db,
        token,
        new Date(NOW.getTime() + SESSION_TTL_MS + 1),
      ),
      null,
    );
    deleteSession(db, token);
    assert.equal(getUserBySessionToken(db, token, NOW), null);
  });

  it("stores a SHA-256 digest, never the raw token", async () => {
    const db = testDb();
    const user = await createUser(db, {
      name: "Ravi",
      email: "r@example.com",
      password: "ride2work",
    });
    const { token } = createSession(db, user.id, NOW);
    const { token_hash } = db
      .prepare("SELECT token_hash FROM sessions")
      .get() as { token_hash: string };
    assert.notEqual(token_hash, token);
    assert.match(token_hash, /^[0-9a-f]{64}$/);
  });
});
