import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isIiitlEmail, passwordProblem } from "@/lib/auth-utils";

describe("IIITL domain & password helpers", () => {
  it("accepts only valid @iiitl.ac.in addresses", () => {
    assert.equal(isIiitlEmail("lci2023012@iiitl.ac.in"), true);
    assert.equal(isIiitlEmail("someone@gmail.com"), false);
  });

  it("validates password length and byte limits", () => {
    assert.ok(passwordProblem("short"));
    assert.equal(passwordProblem("StrongPass123!"), null);
  });
});
