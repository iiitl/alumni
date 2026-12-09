import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { clientIpKey, getClientIp, ipRateLimitKey } from "@/lib/client-ip";

const headers = (values: Record<string, string>) => new Headers(values);

describe("getClientIp", () => {
  afterEach(() => {
    delete process.env.VERCEL;
    delete process.env.CLIENT_IP_HEADER;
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

  it("uses the shared bucket when the proxy's header is missing", () => {
    assert.equal(getClientIp(headers({})), "unknown");
  });

  it("ignores x-real-ip unless told to trust it", () => {
    // Behind a proxy that sets only x-real-ip, x-forwarded-for is the client's own.
    const request = headers({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "203.0.113.8" });
    assert.equal(getClientIp(request), "6.6.6.6");
    assert.equal(getClientIp(headers({ "x-real-ip": "203.0.113.8" })), "unknown");

    process.env.CLIENT_IP_HEADER = "X-Real-IP";
    assert.equal(getClientIp(request), "203.0.113.8");
  });

  it("reads only the header named in CLIENT_IP_HEADER", () => {
    process.env.CLIENT_IP_HEADER = "cf-connecting-ip";
    const request = headers({
      "cf-connecting-ip": "203.0.113.20",
      "x-forwarded-for": "6.6.6.6, 198.51.100.1",
      "x-real-ip": "198.51.100.1",
    });
    assert.equal(getClientIp(request), "203.0.113.20");
    // The header is missing: nothing else is trusted in its place.
    assert.equal(getClientIp(headers({ "x-forwarded-for": "6.6.6.6" })), "unknown");
  });

  it("drops a port the proxy added", () => {
    assert.equal(getClientIp(headers({ "x-forwarded-for": "203.0.113.7:51234" })), "203.0.113.7");
    assert.equal(getClientIp(headers({ "x-forwarded-for": "[2001:db8::1]:443" })), "2001:db8::1");
    assert.equal(getClientIp(headers({ "x-forwarded-for": "[2001:db8::1]" })), "2001:db8::1");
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
    assert.equal(getClientIp(headers({ "x-forwarded-for": "login_ip_1.2.3.4" })), "unknown");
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
