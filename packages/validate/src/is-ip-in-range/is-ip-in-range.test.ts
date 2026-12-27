import { describe, expect, it } from "vitest";
import { isIpInRange } from "./is-ip-in-range.js";

describe("isIpInRange", () => {
    it("matches IPv4 and IPv6 prefixes, including host bits", () => {
        expect(isIpInRange({ text: "10.1.2.3", range: "10.0.0.0/8" })).toBe(
            true,
        );
        expect(isIpInRange({ text: "10.1.2.3", range: "10.1.2.3/8" })).toBe(
            true,
        );
        expect(isIpInRange({ text: "192.168.1.1", range: "10.0.0.0/8" })).toBe(
            false,
        );
        expect(isIpInRange({ text: "8.8.8.8", range: "0.0.0.0/0" })).toBe(true);
        expect(isIpInRange({ text: "8.8.8.8", range: "8.8.8.8/32" })).toBe(
            true,
        );
        expect(isIpInRange({ text: "8.8.8.9", range: "8.8.8.8/32" })).toBe(
            false,
        );
        expect(isIpInRange({ text: "::1", range: "::1/128" })).toBe(true);
        expect(isIpInRange({ text: "::2", range: "::1/128" })).toBe(false);
        expect(
            isIpInRange({ text: "2001:db8::1", range: "2001:db8::/32" }),
        ).toBe(true);
        expect(isIpInRange({ text: "2001:db8::1", range: "::/0" })).toBe(true);
    });

    it("accepts any of several ranges", () => {
        expect(
            isIpInRange({
                text: "10.1.2.3",
                range: ["192.168.0.0/16", "10.0.0.0/8"],
            }),
        ).toBe(true);
        expect(
            isIpInRange({
                text: "1.1.1.1",
                range: ["192.168.0.0/16", "10.0.0.0/8"],
            }),
        ).toBe(false);
        expect(isIpInRange({ text: "1.1.1.1", range: [] })).toBe(false);
    });

    it("keeps families apart, including IPv4-mapped addresses", () => {
        expect(isIpInRange({ text: "::1", range: "0.0.0.0/0" })).toBe(false);
        expect(isIpInRange({ text: "127.0.0.1", range: "::/0" })).toBe(false);
        expect(
            isIpInRange({
                text: "::ffff:10.1.2.3",
                range: "10.0.0.0/8",
            }),
        ).toBe(false);
        expect(
            isIpInRange({
                text: "::ffff:10.1.2.3",
                range: "::ffff:10.0.0.0/104",
            }),
        ).toBe(true);
    });

    it("rejects a dotted IPv4 part in front of ::", () => {
        expect(isIpInRange({ text: "36.0.1.1::", range: "2400::/8" })).toBe(
            false,
        );
        expect(isIpInRange({ text: "102:304::1", range: "1.2.3.4::/16" })).toBe(
            false,
        );
    });

    it("returns false for invalid input", () => {
        expect(isIpInRange({ text: "not-an-ip", range: "10.0.0.0/8" })).toBe(
            false,
        );
        expect(isIpInRange({ text: "10.1.2.3", range: "10.0.0.0" })).toBe(
            false,
        );
        expect(isIpInRange({ text: "", range: "0.0.0.0/0" })).toBe(false);
        expect(isIpInRange({ text: "10.1.2.3", range: "10.0.0.0/33" })).toBe(
            false,
        );
    });
});
