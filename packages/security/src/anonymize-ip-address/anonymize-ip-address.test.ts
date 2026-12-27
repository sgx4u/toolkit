import { describe, expect, it } from "vitest";
import { anonymizeIpAddress } from "./anonymize-ip-address.js";

describe("anonymizeIpAddress", () => {
    it.each([
        ["203.0.113.42", "203.0.113.0"],
        ["10.1.2.3", "10.1.2.0"],
        ["2001:db8:1:2::7", "2001:db8:1::"],
        ["2001:0DB8:0001:0002:0003:0004:0005:0006", "2001:db8:1::"],
        ["::1", "::"],
        ["::", "::"],
        ["fe80::1", "fe80::"],
        ["::ffff:203.0.113.42", "::ffff:203.0.113.0"],
        ["::ffff:cb00:712a", "::ffff:203.0.113.0"],
    ])("cuts %s", (address, expected) => {
        expect(anonymizeIpAddress(address)).toBe(expected);
    });

    it.each([
        "",
        "host",
        "203.0.113",
        "203.0.113.256",
        "203.0.113.42:443",
        "[::1]",
        "fe80::1%eth0",
        " 10.0.0.1",
    ])("gives undefined for %j", (text) => {
        expect(anonymizeIpAddress(text)).toBeUndefined();
    });

    it("reads the prefix lengths", () => {
        const text = "203.0.113.255";
        expect(anonymizeIpAddress({ text, ipv4PrefixLength: 25 })).toBe(
            "203.0.113.128",
        );
        expect(anonymizeIpAddress({ text, ipv4PrefixLength: 99 })).toBe(text);
        expect(anonymizeIpAddress({ text, ipv4PrefixLength: -1 })).toBe(
            "0.0.0.0",
        );
        expect(anonymizeIpAddress({ text, ipv4PrefixLength: Number.NaN })).toBe(
            "0.0.0.0",
        );
        expect(
            anonymizeIpAddress({
                text: "2001:db8:1:2ff::7",
                ipv6PrefixLength: 56,
            }),
        ).toBe("2001:db8:1:200::");
    });
});
