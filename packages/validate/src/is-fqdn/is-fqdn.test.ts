import { describe, expect, it } from "vitest";
import { isFqdn } from "./is-fqdn.js";

describe("isFqdn", () => {
    it("accepts hostnames", () => {
        expect(isFqdn("example.com")).toBe(true);
        expect(isFqdn("localhost")).toBe(false);
        expect(
            isFqdn({ text: "localhost", requireTopLevelDomain: false }),
        ).toBe(true);
        expect(isFqdn("https://example.com")).toBe(false);
    });

    it.each([
        { input: "", expected: false },
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isFqdn(input)).toBe(expected);
    });

    it.each([
        { text: "*.example.com", options: {}, expected: false },
        {
            text: "*.example.com",
            options: { allowWildcard: true },
            expected: true,
        },
        { text: "*.", options: { allowWildcard: true }, expected: false },
        { text: "a*.example.com", options: {}, expected: false },
        { text: ".example.com", options: {}, expected: false },
        { text: "example.com.", options: {}, expected: false },
        { text: "a..example.com", options: {}, expected: false },
        { text: "a_b.example.com", options: {}, expected: false },
        {
            text: "a_b.example.com",
            options: { allowUnderscore: true },
            expected: true,
        },
        {
            text: "localhost",
            options: { requireTopLevelDomain: false },
            expected: true,
        },
        { text: "example.xn--p1ai", options: {}, expected: true },
        { text: "example.c0m", options: {}, expected: false },
        { text: "example.a", options: {}, expected: false },
        {
            text: `${"a".repeat(64)}.example.com`,
            options: {},
            expected: false,
        },
        {
            text: `${"a".repeat(63)}.example.com`,
            options: {},
            expected: true,
        },
        { text: "a".repeat(254), options: {}, expected: false },
        { text: "a/b.com", options: {}, expected: false },
        { text: "a:b.com", options: {}, expected: false },
        {
            text: "*.münchen.de",
            options: { allowWildcard: true, allowInternationalDomain: true },
            expected: true,
        },
        {
            text: "a_b.münchen.de",
            options: {
                allowUnderscore: true,
                allowInternationalDomain: true,
            },
            expected: true,
        },
    ])("returns $expected for $text", ({ text, options, expected }) => {
        expect(isFqdn({ text, ...options })).toBe(expected);
    });

    it("handles international labels and combining marks", () => {
        expect(isFqdn("हिन्दी.भारत")).toBe(false);
        expect(
            isFqdn({ text: "हिन्दी.भारत", allowInternationalDomain: true }),
        ).toBe(true);
        expect(isFqdn("\u0301a.com")).toBe(false);
        expect(isFqdn("a.xn--ab-")).toBe(false);
        expect(
            isFqdn({ text: "münchen.de", allowInternationalDomain: true }),
        ).toBe(true);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "example.com" });
        expect(isFqdn(input)).toBe(true);
        expect(input).toEqual({ text: "example.com" });
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isFqdn(`${"a.".repeat(50_000)}com`)).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it("measures an international name as the punycode DNS stores", () => {
        const label = `${"ü".repeat(58)}.de`;
        expect(isFqdn({ text: label, allowInternationalDomain: true })).toBe(
            false,
        );
        expect(
            isFqdn({
                text: `${"ü".repeat(40)}.de`,
                allowInternationalDomain: true,
            }),
        ).toBe(true);
        const name = `${Array.from({ length: 6 }, () => "ü".repeat(40)).join(".")}.de`;
        expect(isFqdn({ text: name, allowInternationalDomain: true })).toBe(
            false,
        );
        expect(
            isFqdn({
                text: "a_ü.example.com",
                allowInternationalDomain: true,
                allowUnderscore: true,
            }),
        ).toBe(true);
    });

    it("reads the first and last character of each label", () => {
        expect(isFqdn("a.com")).toBe(true);
        expect(isFqdn("-a.com")).toBe(false);
        expect(isFqdn("a-.com")).toBe(false);
        expect(isFqdn("a!b.com")).toBe(false);
        expect(isFqdn("_a.com")).toBe(false);
        expect(isFqdn("a_.com")).toBe(false);
        expect(isFqdn("a_b.com")).toBe(false);
        expect(isFqdn({ text: "_a.com", allowUnderscore: true })).toBe(true);
        expect(isFqdn({ text: "a_.com", allowUnderscore: true })).toBe(true);
        expect(isFqdn({ text: "a_b.com", allowUnderscore: true })).toBe(true);
        expect(isFqdn({ text: "_.com", allowUnderscore: true })).toBe(true);
        expect(isFqdn({ text: "a!b.com", allowUnderscore: true })).toBe(false);
        expect(isFqdn({ text: "ab!.com", allowUnderscore: true })).toBe(false);
        expect(isFqdn({ text: "!ab.com", allowUnderscore: true })).toBe(false);
    });

    it("reads a punycode top-level label", () => {
        expect(isFqdn("example.xn--p1ai")).toBe(true);
        expect(isFqdn("example.XN--P1AI")).toBe(true);
        expect(isFqdn("example.xn--a")).toBe(false);
        expect(isFqdn("example.xn--ab-")).toBe(false);
        expect(isFqdn("example.xn--p1a!")).toBe(false);
        expect(isFqdn("example.d3")).toBe(false);
        expect(isFqdn("example.abc123")).toBe(false);
        expect(isFqdn(`example.xn--${"a".repeat(60)}`)).toBe(false);
        expect(
            isFqdn({ text: "example.xn--añ", allowInternationalDomain: true }),
        ).toBe(false);
        expect(
            isFqdn({ text: "example.xn--a1ñ", allowInternationalDomain: true }),
        ).toBe(false);
        expect(
            isFqdn({
                text: "example.e\u0301a",
                allowInternationalDomain: true,
            }),
        ).toBe(true);
        expect(
            isFqdn({ text: "example.\u0301a", allowInternationalDomain: true }),
        ).toBe(false);
        expect(
            isFqdn({ text: "example.é", allowInternationalDomain: true }),
        ).toBe(false);
    });

    it("rejects an international label the URL parser refuses", () => {
        expect(
            isFqdn({ text: "xn--ü.com", allowInternationalDomain: true }),
        ).toBe(false);
    });
});
