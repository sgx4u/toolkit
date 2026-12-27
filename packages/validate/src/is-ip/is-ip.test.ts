import { describe, expect, it } from "vitest";
import { isIp } from "./is-ip.js";

describe("isIp", () => {
    it("accepts IPv4 and IPv6 by default", () => {
        expect(isIp("127.0.0.1")).toBe(true);
        expect(isIp("255.255.255.255")).toBe(true);
        expect(isIp("::1")).toBe(true);
        expect(isIp("2001:db8::8a2e:370:7334")).toBe(true);
        expect(isIp({ text: "::", version: "any" })).toBe(true);
    });

    it("keeps one family", () => {
        expect(isIp({ text: "127.0.0.1", version: 4 })).toBe(true);
        expect(isIp({ text: "::1", version: 4 })).toBe(false);
        expect(isIp({ text: "::1", version: 6 })).toBe(true);
        expect(isIp({ text: "127.0.0.1", version: 6 })).toBe(false);
    });

    it("rejects other shapes", () => {
        expect(isIp("01.2.3.4")).toBe(false);
        expect(isIp("256.1.1.1")).toBe(false);
        expect(isIp("1.2.3")).toBe(false);
        expect(isIp("fe80::1%eth0")).toBe(false);
        expect(isIp("1::2::3")).toBe(false);
        expect(isIp(" 127.0.0.1")).toBe(false);
        expect(isIp("")).toBe(false);
    });
});
