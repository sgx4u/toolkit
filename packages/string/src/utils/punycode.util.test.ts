import { describe, expect, it } from "vitest";
import { readDomain } from "./punycode.util.js";

const domainToPunycode = (text: string) => readDomain(text)?.ascii;
const domainFromPunycode = (text: string) => readDomain(text)?.unicode;

describe("punycode", () => {
    it("encodes and decodes a domain", () => {
        expect(domainToPunycode("bücher.example")).toBe(
            "xn--bcher-kva.example",
        );
        expect(domainFromPunycode("xn--bcher-kva.example")).toBe(
            "bücher.example",
        );
        expect(domainToPunycode("")).toBeUndefined();
        expect(domainFromPunycode("xn--")).toBeUndefined();
        expect(domainToPunycode("-a")).toBeUndefined();
        expect(domainToPunycode("a-")).toBeUndefined();
        expect(domainFromPunycode("xn--a")).toBeUndefined();
        expect(domainToPunycode("-a")).toBeUndefined();
        expect(domainToPunycode("a-")).toBeUndefined();
        expect(domainToPunycode("\u0301a")).toBeUndefined();
        expect(domainToPunycode("a_b")).toBeUndefined();
        expect(domainToPunycode("a b")).toBeUndefined();
        expect(domainToPunycode("😀")).toBe("xn--e28h");
        expect(domainFromPunycode("xn--e28h")).toBe("😀");
        expect(domainFromPunycode("xn--99999a")).toBeUndefined();
        expect(domainFromPunycode("xn--bcher-kva")).toBe("bücher");
        expect(
            domainToPunycode(
                [
                    "a".repeat(63),
                    "a".repeat(63),
                    "a".repeat(63),
                    "a".repeat(61),
                ].join("."),
            ),
        ).toHaveLength(253);
        expect(
            domainToPunycode(
                [
                    "a".repeat(63),
                    "a".repeat(63),
                    "a".repeat(63),
                    "a".repeat(62),
                ].join("."),
            ),
        ).toBeUndefined();
        expect(domainToPunycode("ü".repeat(57))).toHaveLength(63);
        expect(domainToPunycode("ü".repeat(58))).toBeUndefined();
        expect(domainFromPunycode("xn--mnchen-3ya")).toBe("münchen");
        expect(domainToPunycode("XN--MNCHEN-3YA")).toBe("xn--mnchen-3ya");
        expect(domainFromPunycode("xn--!")).toBeUndefined();
        expect(domainToPunycode("xn--!")).toBeUndefined();
        expect(domainFromPunycode("xn--zzzzzzzz")).toBeUndefined();
        expect(domainToPunycode(`${"a.".repeat(127)}a`)).toBeUndefined();
        expect(domainToPunycode(`${"a.".repeat(254)}a`)).toBeUndefined();
        expect(domainFromPunycode(`${"a.".repeat(254)}a`)).toBeUndefined();
        expect(domainFromPunycode("xn--é-abc")).toBeUndefined();
        expect(domainToPunycode("xn--é-abc")).toBeUndefined();
        expect(domainFromPunycode("xn--!a")).toBeUndefined();
        expect(domainFromPunycode("xn---a")).toBeUndefined();
        expect(domainToPunycode("xn---a")).toBeUndefined();
        expect(domainFromPunycode("xn--bcher-kva")).toBe("bücher");
        expect(domainFromPunycode("xn--bcher-kva.de")).toBe("bücher.de");
    });
});
