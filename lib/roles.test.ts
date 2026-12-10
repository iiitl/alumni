import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getOwnerEmail, isOwnerEmail, resolveEffectiveRole } from "@/lib/roles";

describe("owner and role resolution", () => {
  afterEach(() => {
    delete process.env.OWNER_EMAIL;
  });

  it("grants owner strictly to the single @iiitl.ac.in OWNER_EMAIL", () => {
    process.env.OWNER_EMAIL = "owner@iiitl.ac.in";
    assert.equal(getOwnerEmail(), "owner@iiitl.ac.in");
    assert.equal(isOwnerEmail("OWNER@iiitl.ac.in"), true);
    assert.equal(resolveEffectiveRole("owner@iiitl.ac.in", "user"), "owner");
    // Even if DB had a stale "owner" role on another account, only .env OWNER_EMAIL is owner.
    assert.equal(resolveEffectiveRole("other@iiitl.ac.in", "owner"), "user");
  });

  it("ignores non-iiitl OWNER_EMAIL values", () => {
    process.env.OWNER_EMAIL = "owner@gmail.com";
    assert.equal(getOwnerEmail(), null);
    assert.equal(resolveEffectiveRole("owner@gmail.com", "owner"), "user");
  });

  it("preserves database admin role and defaults others to user", () => {
    process.env.OWNER_EMAIL = "owner@iiitl.ac.in";
    assert.equal(resolveEffectiveRole("admin@iiitl.ac.in", "admin"), "admin");
    assert.equal(resolveEffectiveRole("member@iiitl.ac.in", "user"), "user");
  });
});
