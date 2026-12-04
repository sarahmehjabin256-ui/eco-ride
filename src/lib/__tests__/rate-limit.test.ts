import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { maskEmail } from "../logger.ts";
import { RateLimiter } from "../rate-limit.ts";

describe("RateLimiter", () => {
  it("blocks after the limit and frees the key when the window ends", () => {
    const limiter = new RateLimiter(3, 1000);
    for (let i = 0; i < 3; i++) {
      assert.equal(limiter.retryAfter("k", 0), 0);
      limiter.hit("k", 0);
    }
    assert.equal(limiter.retryAfter("k", 100), 900);
    assert.equal(limiter.retryAfter("other", 100), 0);
    assert.equal(limiter.retryAfter("k", 1000), 0);
  });

  it("reset clears a key", () => {
    const limiter = new RateLimiter(1, 1000);
    limiter.hit("k", 0);
    limiter.reset("k");
    assert.equal(limiter.retryAfter("k", 1), 0);
  });
});

describe("maskEmail", () => {
  it("hides the local part", () => {
    assert.equal(maskEmail("asha@example.com"), "a***@example.com");
    assert.equal(maskEmail("bad"), "***");
  });
});
