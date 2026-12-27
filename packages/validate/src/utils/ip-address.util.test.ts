import { describe, expect, it } from "vitest";
import { isIp } from "../is-ip/is-ip.js";
import { isIpRange } from "../is-ip-range/is-ip-range.js";
import {
    embeddedIpv4Bytes,
    ipAddressInRange,
    parseIpAddress,
    parseIpRange,
} from "./ip-address.util.js";

describe("parseIpAddress", () => {
    it("agrees with isIp on ordinary forms", () => {
        const samples = [
            "127.0.0.1",
            "255.255.255.255",
            "0.0.0.0",
            "::1",
            "::",
            "2001:db8::8a2e:370:7334",
            "2001:0db8:0000:0000:0000:0000:0000:0001",
            "::ffff:192.0.2.1",
            "::ffff:c000:201",
            "::192.0.2.1",
            "64:ff9b::192.0.2.1",
            "2002:c000:0201::1",
            "fe80::1",
            "FFFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF:FFFF",
            "1:2:3:4:5:6:7:8",
            "1:2:3:4:5:6:7::",
            "::2:3:4:5:6:7:8",
            "1::",
            "01.2.3.4",
            "1.2.3",
            "fe80::1%eth0",
            "1::2::3",
            " 127.0.0.1",
            "",
            "2130706433",
            "0177.0.0.1",
        ];
        for (const sample of samples) {
            expect(parseIpAddress(sample) !== undefined).toBe(isIp(sample));
        }
    });
});

describe("parseIpRange", () => {
    it("agrees with isIpRange on ordinary forms", () => {
        const samples = [
            "192.168.0.0/16",
            "10.1.2.3/8",
            "0.0.0.0/0",
            "::1/128",
            "2001:db8::/32",
            "192.168.0.0/33",
            "::1/129",
            "192.168.0.0",
            "192.168.0.0/",
            "192.168.0.0/00",
            "",
        ];
        for (const sample of samples) {
            expect(parseIpRange(sample) !== undefined).toBe(isIpRange(sample));
        }
    });
});

describe("parsers on generated texts", () => {
    it("agree with isIp and isIpRange", () => {
        const texts = generateTexts(20_000);
        const addresses = texts.filter(
            (text) => (parseIpAddress(text) !== undefined) !== isIp(text),
        );
        const ranges = texts
            .flatMap((text) => [`${text}/8`, `${text}/64`, `${text}/129`])
            .filter(
                (text) =>
                    (parseIpRange(text) !== undefined) !== isIpRange(text),
            );

        expect(addresses).toEqual([]);
        expect(ranges).toEqual([]);
    });
});

describe("ipAddressInRange", () => {
    it("matches prefix bits and rejects the other family", () => {
        const address = parseIpAddress("10.1.2.3")!;
        const range = parseIpRange("10.0.0.0/8")!;
        expect(ipAddressInRange(address, range)).toBe(true);
        expect(ipAddressInRange(parseIpAddress("11.0.0.1")!, range)).toBe(
            false,
        );
        expect(ipAddressInRange(parseIpAddress("::1")!, range)).toBe(false);
    });
});

describe("embeddedIpv4Bytes", () => {
    it("reads mapped, compatible, NAT64 and 6to4 addresses", () => {
        expect(
            embeddedIpv4Bytes(parseIpAddress("::ffff:192.0.2.1")!.bytes),
        ).toEqual([192, 0, 2, 1]);
        expect(
            embeddedIpv4Bytes(parseIpAddress("::ffff:c000:201")!.bytes),
        ).toEqual([192, 0, 2, 1]);
        expect(embeddedIpv4Bytes(parseIpAddress("::192.0.2.1")!.bytes)).toEqual(
            [192, 0, 2, 1],
        );
        expect(
            embeddedIpv4Bytes(parseIpAddress("64:ff9b::192.0.2.1")!.bytes),
        ).toEqual([192, 0, 2, 1]);
        expect(
            embeddedIpv4Bytes(parseIpAddress("2002:c000:0201::1")!.bytes),
        ).toEqual([192, 0, 2, 1]);
        expect(embeddedIpv4Bytes(parseIpAddress("::1")!.bytes)).toBeUndefined();
        expect(
            embeddedIpv4Bytes(parseIpAddress("2001:db8::1")!.bytes),
        ).toBeUndefined();
    });
});

/**
 * Builds `count` texts that look like addresses: groups joined by colons,
 * with dotted IPv4 parts and `::` in any place. The same texts each run.
 */
function generateTexts(count: number): string[] {
    let seed = 3;
    const random = (limit: number): number => {
        seed = (seed * 16_807) % 2_147_483_647;
        return seed % limit;
    };
    const groups = ["0", "1", "ab", "FFFF", "00001", "g", "1.2.3.4", ""];

    return Array.from({ length: count }, () => {
        const text = Array.from(
            { length: 1 + random(9) },
            () => groups[random(groups.length)],
        ).join(":");
        if (random(2) === 0) return text;

        const at = random(text.length + 1);
        return `${text.slice(0, at)}::${text.slice(at)}`;
    });
}
