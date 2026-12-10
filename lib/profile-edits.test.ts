import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { changedMemberFields } from "@/lib/profile-edits";

describe("changedMemberFields", () => {
  const current = { headline: "SDE at Acme", company: "Acme", city: null };

  it("ignores fields sent back unchanged", () => {
    assert.deepEqual(
      changedMemberFields(current, { headline: " SDE at Acme ", company: "Acme", city: "" }),
      {}
    );
  });

  it("returns only the fields that changed, trimmed", () => {
    assert.deepEqual(
      changedMemberFields(current, { headline: "SDE at Acme", company: " Globex ", city: "Pune" }),
      { company: "Globex", city: "Pune" }
    );
  });

  it("counts clearing a field as an edit", () => {
    assert.deepEqual(changedMemberFields(current, { company: "" }), { company: "" });
  });

  it("skips fields that are missing or not text", () => {
    assert.deepEqual(changedMemberFields(current, { company: 42, bio: "hello" }), {});
  });

  it("cuts values to the field's length limit", () => {
    const { city } = changedMemberFields(current, { city: "x".repeat(500) });
    assert.equal(city?.length, 120);
  });
});
