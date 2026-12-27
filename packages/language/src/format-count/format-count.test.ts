import { describe, expect, it } from "vitest";
import { formatCount } from "./format-count.js";

describe("formatCount", () => {
    it("formats the number and the English noun", () => {
        expect(formatCount({ text: "apple", count: 1 })).toBe("1 apple");
        expect(formatCount({ text: "apple", count: 2 })).toBe("2 apples");
        expect(formatCount({ text: "cat", count: 2 })).toBe("2 cats");
        expect(formatCount({ text: "", count: 2 })).toBe("2");
        expect(formatCount({ text: "mouse", count: 2 })).toBe("2 mice");
        expect(formatCount({ text: "cats", count: 1 })).toBe("1 cat");
        expect(formatCount({ text: "boxes", count: 1 })).toBe("1 box");
        expect(formatCount({ text: "cat", count: -0 })).toBe("0 cats");
        expect(formatCount({ text: "child", count: -1 })).toBe("-1 child");
        expect(formatCount({ text: "cat", count: -2 })).toBe("-2 cats");
        expect(formatCount({ text: "file(s)", count: 1 })).toBe("1 file");
        expect(formatCount({ text: "file(s)", count: 2 })).toBe("2 files");
    });

    it("uses a valid locale for the number and ignores a malformed one", () => {
        expect(formatCount({ text: "cat", count: 1000, locale: "en" })).toBe(
            "1,000 cats",
        );
        expect(formatCount({ text: "cat", count: 1000, locale: "en_US" })).toBe(
            "1,000 cats",
        );
        expect(formatCount({ text: "cat", count: 1000, locale: "de" })).toBe(
            "1.000 cats",
        );
    });

    it("returns undefined for a non-finite count and copies unicode nouns", () => {
        expect(
            formatCount({ text: "cat", count: Number.POSITIVE_INFINITY }),
        ).toBeUndefined();
        expect(formatCount({ text: "cat", count: Number.NaN })).toBeUndefined();
        expect(formatCount({ text: "👨‍👩‍👧", count: 2 })).toBe("2 👨‍👩‍👧s");
        expect(formatCount({ text: "e\u0301", count: 2 })).toBe("2 e\u0301s");
        expect(formatCount({ text: "\uD800", count: 2 })).toBe("2 \uD800s");
    });

    it("inflects the noun before of and reads a word ending in -is", () => {
        expect(formatCount({ text: "cup of coffee", count: 2 })).toBe(
            "2 cups of coffee",
        );
        expect(formatCount({ text: "mantis", count: 1 })).toBe("1 mantis");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "apple", count: 2, locale: "en" });
        expect(formatCount(input)).toBe("2 apples");
        expect(input).toEqual({ text: "apple", count: 2, locale: "en" });
    });

    it("keeps a possessive whole", () => {
        expect(formatCount({ text: "McDonald's", count: 1 })).toBe(
            "1 McDonald's",
        );
    });

    it("inflects nouns of each kind", () => {
        expect(formatCount({ text: "apple", count: 2, locale: "en" })).toBe(
            "2 apples",
        );
        expect(formatCount({ text: "APPLE", count: 2, locale: "en" })).toBe(
            "2 APPLES",
        );
        expect(formatCount({ text: "sheep", count: 2, locale: "en" })).toBe(
            "2 sheep",
        );
        expect(formatCount({ text: "analysis", count: 2, locale: "en" })).toBe(
            "2 analyses",
        );
        expect(formatCount({ text: "analyses", count: 1, locale: "en" })).toBe(
            "1 analysis",
        );
        expect(formatCount({ text: "berry", count: 2, locale: "en" })).toBe(
            "2 berries",
        );
        expect(formatCount({ text: "berries", count: 1, locale: "en" })).toBe(
            "1 berry",
        );
        expect(formatCount({ text: "day", count: 2, locale: "en" })).toBe(
            "2 days",
        );
        expect(formatCount({ text: "child", count: 1, locale: "en" })).toBe(
            "1 child",
        );
        expect(formatCount({ text: "children", count: 2, locale: "en" })).toBe(
            "2 children",
        );
        expect(formatCount({ text: "city", count: 2, locale: "en" })).toBe(
            "2 cities",
        );
        expect(formatCount({ text: "box", count: 2, locale: "en" })).toBe(
            "2 boxes",
        );
        expect(formatCount({ text: "cacti", count: 2, locale: "en" })).toBe(
            "2 cacti",
        );
        expect(formatCount({ text: "fireman", count: 2, locale: "en" })).toBe(
            "2 firemen",
        );
        expect(formatCount({ text: "iPhone", count: 2, locale: "en" })).toBe(
            "2 iPhones",
        );
        expect(formatCount({ text: "firemen", count: 1, locale: "en" })).toBe(
            "1 fireman",
        );
        expect(formatCount({ text: "bookshelf", count: 2, locale: "en" })).toBe(
            "2 bookshelves",
        );
        expect(formatCount({ text: "bluetooth", count: 2, locale: "en" })).toBe(
            "2 bluetooths",
        );
        expect(formatCount({ text: "movies", count: 1, locale: "en" })).toBe(
            "1 movie",
        );
        expect(formatCount({ text: "menus", count: 1, locale: "en" })).toBe(
            "1 menu",
        );
        expect(formatCount({ text: "glass", count: 2, locale: "en" })).toBe(
            "2 glasses",
        );
        expect(formatCount({ text: "glasses", count: 1, locale: "en" })).toBe(
            "1 glass",
        );
        expect(formatCount({ text: "bus", count: 1, locale: "en" })).toBe(
            "1 bus",
        );
        expect(formatCount({ text: "alias", count: 2, locale: "en" })).toBe(
            "2 aliases",
        );
        expect(formatCount({ text: "beach", count: 2, locale: "en" })).toBe(
            "2 beaches",
        );
        expect(formatCount({ text: "ox", count: 2, locale: "en" })).toBe(
            "2 oxen",
        );
    });

    it("shows a count that rounds to zero without its sign", () => {
        expect(formatCount({ text: "apple", count: -0.0001 })).toBe("0 apples");
        expect(formatCount({ text: "", count: -0.0004 })).toBe("0");
        expect(formatCount({ text: "apple", count: -0.001 })).toBe(
            "-0.001 apples",
        );
    });

    it("writes English digits for a locale Intl does not know", () => {
        expect(
            formatCount({ text: "cat", count: 1_234_567, locale: "xx" }),
        ).toBe("1,234,567 cats");
    });
});
