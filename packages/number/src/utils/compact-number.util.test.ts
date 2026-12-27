import { describe, expect, it } from "vitest";
import { readCompactMultiplier } from "./compact-number.util.js";

describe("readCompactMultiplier", () => {
    it.each([
        ["K", "en", 1e3],
        ["crore", "en", 1e7],
        ["L", "en-IN", 1e5],
        ["Mio", "de", 1e6],
        ["B", "tr", 1e3],
    ])("reads %j in %s", (suffix, locale, multiplier) => {
        expect(readCompactMultiplier(suffix, locale)).toBe(multiplier);
    });

    it("keeps apart two suffixes that differ by letter case", () => {
        expect(readCompactMultiplier("M", "to")).toBe(1e6);
        expect(readCompactMultiplier("m", "to")).toBe(1e4);
    });

    it.each(["", "x", "USD", "a".repeat(100)])("refuses %j", (suffix) => {
        expect(readCompactMultiplier(suffix, "en")).toBeUndefined();
    });
});

describe("a word the locale writes for two sizes", () => {
    it.each([
        ["কো", "bn"],
        ["करोड", "ne"],
    ])("refuses %j in %s", (suffix, locale) => {
        expect(readCompactMultiplier(suffix, locale)).toBeUndefined();
    });
});
