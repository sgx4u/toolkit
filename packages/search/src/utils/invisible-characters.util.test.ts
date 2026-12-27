import { describe, expect, it } from "vitest";
import {
    isInvisibleAt,
    removeInvisibleCharacters,
} from "./invisible-characters.util.js";

describe("invisible characters", () => {
    it("removes each one, and keeps a zero-width space", () => {
        expect(
            removeInvisibleCharacters(
                "a\u00ADb\u200Cc\u200Dd\u2060e\uFEFFf\u200Bg",
            ),
        ).toBe("abcdef\u200Bg");
    });

    it("keeps a joiner that makes one emoji of two", () => {
        const family = "👨\u200D👩\u200D👧";
        const worker = "👩🏽\u200D💻";
        const flag = "🏳\uFE0F\u200D🌈";
        for (const emoji of [family, worker, flag]) {
            expect(removeInvisibleCharacters(emoji)).toBe(emoji);
        }
        expect(removeInvisibleCharacters("a\u200D👩 👩\u200Da")).toBe(
            "a👩 👩a",
        );
    });

    it("says whether one place holds such a character", () => {
        expect(isInvisibleAt("a\u00AD", 1)).toBe(true);
        expect(isInvisibleAt("a\u00AD", 0)).toBe(false);
        expect(isInvisibleAt("👨\u200D👩", 2)).toBe(false);
    });
});
