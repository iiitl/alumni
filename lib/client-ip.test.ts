import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { clientIpKey, getClientIp, ipRateLimitKey } from "@/lib/client-ip";

const headers = (values: Record<string, string>) => new Headers(values);

describe("getClientIp", () => {
  afterEach(() => {
    delete process.env.VERCEL;
  });

  it("trusts only the last x-forwarded-for entry behind a reverse proxy", () => {
    // The client sent "1.1.1.1, 2.2.2.2"; the proxy appended the address it saw.
    const ip = getClientIp(headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 203.0.113.7" }));
    assert.equal(ip, "203.0.113.7");
  });

  it("gives every forged chain from one client the same address", () => {
    const a = getClientIp(headers({ "x-forwarded-for": "9.9.9.1, 203.0.113.7" }));
    const b = getClientIp(headers({ "x-forwarded-for": "9.9.9.2, 203.0.113.7" }));
    assert.equal(a, b);
  });

  it("falls back to x-real-ip, then to a shared bucket", () => {
    assert.equal(getClientIp(headers({ "x-real-ip": "203.0.113.8" })), "203.0.113.8");
    assert.equal(getClientIp(headers({})), "unknown");
  });

  it("uses the address Vercel reports when running there", () => {
    process.env.VERCEL = "1";
    const ip = getClientIp(
      headers({ "x-real-ip": "203.0.113.9", "x-forwarded-for": "203.0.113.9" })
    );
    assert.equal(ip, "203.0.113.9");
  });

  it("rejects values that aren't shaped like an address", () => {
    assert.equal(getClientIp(headers({ "x-forwarded-for": "<script>alert(1)</script>" })), "unknown");
    assert.equal(getClientIp(headers({ "x-forwarded-for": "a".repeat(500) })), "unknown");
    assert.equal(getClientIp(headers({ "x-real-ip": "login_ip_1.2.3.4" })), "unknown");
  });

  it("lowercases IPv6 so one address has one spelling", () => {
    assert.equal(getClientIp(headers({ "x-forwarded-for": "2001:DB8::1" })), "2001:db8::1");
  });
});

describe("ipRateLimitKey", () => {
  it("keeps an IPv4 address as it is", () => {
    assert.equal(ipRateLimitKey("203.0.113.7"), "203.0.113.7");
    assert.equal(ipRateLimitKey("::ffff:203.0.113.7"), "203.0.113.7");
  });

  it("groups IPv6 addresses by their /64", () => {
    const key = ipRateLimitKey("2001:db8:1:2:aaaa:bbbb:cccc:dddd");
    assert.equal(key, "2001:db8:1:2::/64");
    assert.equal(ipRateLimitKey("2001:db8:1:2::1"), key);
    assert.equal(ipRateLimitKey("2001:0db8:0001:0002:0:0:0:9"), key);
    assert.notEqual(ipRateLimitKey("2001:db8:1:3::1"), key);
  });

  it("expands a shortened IPv6 address before taking the prefix", () => {
    assert.equal(ipRateLimitKey("2001:db8::1"), "2001:db8:0:0::/64");
    assert.equal(ipRateLimitKey("::1"), "0:0:0:0::/64");
  });

  it("passes the shared bucket through", () => {
    assert.equal(ipRateLimitKey("unknown"), "unknown");
  });
});

describe("clientIpKey", () => {
  it("combines both steps", () => {
    const key = clientIpKey(headers({ "x-forwarded-for": "1.1.1.1, 2001:db8:1:2::5" }));
    assert.equal(key, "2001:db8:1:2::/64");
  });
});
