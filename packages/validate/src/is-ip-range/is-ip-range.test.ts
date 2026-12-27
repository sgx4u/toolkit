import { describe, expect, it } from "vitest";
import { isIpRange } from "./is-ip-range.js";

describe("isIpRange", () => {
    it("accepts IPv4 and IPv6 CIDR notation", () => {
        expect(isIpRange("192.168.0.0/16")).toBe(true);
        expect(isIpRange("10.1.2.3/8")).toBe(true);
        expect(isIpRange("0.0.0.0/0")).toBe(true);
        expect(isIpRange("::1/128")).toBe(true);
        expect(isIpRange("2001:db8::/32")).toBe(true);
    });

    it("rejects a prefix that is out of range", () => {
        expect(isIpRange("192.168.0.0/33")).toBe(false);
        expect(isIpRange("::1/129")).toBe(false);
        expect(isIpRange("192.168.0.0/-1")).toBe(false);
    });

    it("rejects a prefix that is not a whole number in digits", () => {
        for (const range of [
            "::/10.255",
            "2001:db8::/32.5",
            "::/0.5",
            "::/127.9999",
            "10.0.0.0/8.5",
        ]) {
            expect(isIpRange(range)).toBe(false);
        }
    });

    it("rejects other shapes", () => {
        expect(isIpRange("192.168.0.0")).toBe(false);
        expect(isIpRange("192.168.0.0/")).toBe(false);
        expect(isIpRange("192.168.0.0/16/1")).toBe(false);
        expect(isIpRange("/16")).toBe(false);
        expect(isIpRange("")).toBe(false);
    });
});
