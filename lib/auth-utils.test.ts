import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isAllowedMemberAccount, isIiitlEmail, passwordProblem } from "@/lib/auth-utils";

describe("IIITL domain & password helpers", () => {
  it("accepts only valid @iiitl.ac.in addresses", () => {
    assert.equal(isIiitlEmail("lci2023012@iiitl.ac.in"), true);
    assert.equal(isIiitlEmail("someone@gmail.com"), false);
  });

  it("allows @iiitl.ac.in members and verified alumni with a claimed alumnusId", () => {
    assert.equal(isAllowedMemberAccount("lci2023012@iiitl.ac.in", null, "unverified"), true);
    assert.equal(
      isAllowedMemberAccount("personal@gmail.com", "507f1f77bcf86cd799439011", "verified"),
      true
    );
    assert.equal(
      isAllowedMemberAccount("personal@gmail.com", "507f1f77bcf86cd799439011", "pending"),
      false
    );
    assert.equal(isAllowedMemberAccount("personal@gmail.com", null, "verified"), false);
  });

  it("validates password length and byte limits", () => {
    assert.ok(passwordProblem("short"));
    assert.equal(passwordProblem("StrongPass123!"), null);
  });
});
