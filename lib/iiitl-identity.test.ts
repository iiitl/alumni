import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  inferCohortRole,
  inferIdentityFromEmailOrRoll,
  parseIiitlRoll,
  resolveInitialVerificationStatus,
} from "@/lib/iiitl-identity";

const DEC_2026 = new Date(Date.UTC(2026, 11, 10)); // Dec 10, 2026

describe("parseIiitlRoll", () => {
  it("parses lci2023012 as CSAI current student in Dec 2026", () => {
    const parsed = parseIiitlRoll("lci2023012", DEC_2026);
    assert.ok(parsed);
    assert.equal(parsed.rollNumber, "LCI2023012");
    assert.equal(parsed.branch, "CSAI");
    assert.equal(parsed.degree, "B.Tech");
    assert.equal(parsed.joiningYear, 2023);
    assert.equal(parsed.graduationYear, 2027);
    assert.equal(parsed.inferredMemberRole, "student");
  });

  it("maps lcb -> CSB, lit -> IT, lcs -> CSE", () => {
    assert.equal(parseIiitlRoll("LCB2022010", DEC_2026)?.branch, "CSB");
    assert.equal(parseIiitlRoll("LIT2021005", DEC_2026)?.branch, "IT");
    assert.equal(parseIiitlRoll("LCS2020001", DEC_2026)?.branch, "CSE");
  });

  it("classifies graduated cohorts as alumni after June 1 of graduation year", () => {
    const grad2026 = parseIiitlRoll("lcs2022015", DEC_2026);
    assert.ok(grad2026);
    assert.equal(grad2026.graduationYear, 2026);
    assert.equal(grad2026.inferredMemberRole, "alumni");
  });

  it("rejects unknown prefixes and out-of-range years", () => {
    assert.equal(parseIiitlRoll("XYZ2023012", DEC_2026), null);
    assert.equal(parseIiitlRoll("LCI2010012", DEC_2026), null);
    assert.equal(parseIiitlRoll("LCI2099012", DEC_2026), null);
  });
});

describe("inferCohortRole", () => {
  it("switches from student to alumni on June 1 of graduation year", () => {
    assert.equal(inferCohortRole(2027, new Date(Date.UTC(2027, 4, 31))), "student");
    assert.equal(inferCohortRole(2027, new Date(Date.UTC(2027, 5, 1))), "alumni");
  });
});

describe("inferIdentityFromEmailOrRoll", () => {
  it("auto-verifies from @iiitl.ac.in email containing roll number", () => {
    const res = inferIdentityFromEmailOrRoll({
      email: "lci2023012@iiitl.ac.in",
      now: DEC_2026,
    });
    assert.equal(res.verified, true);
    assert.equal(res.verificationMethod, "email_roll");
    assert.equal(res.branch, "CSAI");
    assert.equal(res.joiningYear, 2023);
    assert.equal(res.graduationYear, 2027);
    assert.equal(res.memberRole, "student");
  });

  it("falls back to explicit roll number when email is name-based", () => {
    const res = inferIdentityFromEmailOrRoll({
      email: "aarav.mehta@iiitl.ac.in",
      rollNumber: "lit2019008",
      now: DEC_2026,
    });
    assert.equal(res.verified, true);
    assert.equal(res.verificationMethod, "roll_number");
    assert.equal(res.branch, "IT");
    assert.equal(res.memberRole, "alumni");
  });

  it("returns unverified for non-roll emails without a roll number", () => {
    const res = inferIdentityFromEmailOrRoll({
      email: "prof.sharma@iiitl.ac.in",
      now: DEC_2026,
    });
    assert.equal(res.verified, false);
    assert.equal(res.verificationMethod, "none");
  });
});

describe("resolveInitialVerificationStatus", () => {
  it("keeps students and faculty unverified until approved by an admin", () => {
    assert.equal(resolveInitialVerificationStatus("student", "email_roll"), "unverified");
    assert.equal(resolveInitialVerificationStatus("student", "roll_number"), "unverified");
    assert.equal(resolveInitialVerificationStatus("faculty", "none"), "unverified");
  });

  it("auto-verifies alumni signing up with an @iiitl.ac.in roll email, and always verifies site owner", () => {
    assert.equal(resolveInitialVerificationStatus("alumni", "email_roll"), "verified");
    assert.equal(resolveInitialVerificationStatus("alumni", "roll_number"), "unverified");
    assert.equal(resolveInitialVerificationStatus("student", "none", true), "verified");
    assert.equal(resolveInitialVerificationStatus("faculty", "none", true), "verified");
  });
});
