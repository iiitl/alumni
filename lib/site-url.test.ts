import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { siteUrl } from "@/lib/site-url";

describe("siteUrl", () => {
  afterEach(() => {
    delete process.env.AUTH_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  });

  it("is AUTH_URL when that is set", () => {
    process.env.AUTH_URL = "https://alumni.example.org";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "something-else.vercel.app";
    assert.equal(siteUrl(), "https://alumni.example.org");
  });

  it("falls back to the production domain Vercel provides", () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "alumni.example.org";
    assert.equal(siteUrl(), "https://alumni.example.org");
    assert.equal(String(new URL("/verify-email", siteUrl()!)), "https://alumni.example.org/verify-email");
  });

  it("is null when neither is set, or AUTH_URL is blank", () => {
    assert.equal(siteUrl(), null);
    process.env.AUTH_URL = "  ";
    assert.equal(siteUrl(), null);
  });
});
