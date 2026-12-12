import { describe, expect, it } from "vitest";
import { formatDate, getLocaleDatePattern } from "../index.js";

describe("getLocaleDatePattern", () => {
    it.each([
        { locale: "en-US", expected: "MM/dd/yyyy" },
        { locale: "en-GB", expected: "dd/MM/yyyy" },
        { locale: "de", expected: "dd.MM.yyyy" },
        { locale: "ja", expected: "yyyy/MM/dd" },
        { locale: "ko", expected: "yyyy. MM. dd." },
    ])("returns $expected for $locale", ({ locale, expected }) => {
        expect(getLocaleDatePattern({ locale })).toBe(expected);
    });

    it("skips parts that are not a day, month, year, or separator", () => {
        expect(getLocaleDatePattern({ locale: "ja-JP-u-ca-japanese" })).toBe(
            "yyyy/MM/dd",
        );
    });

    it("uses the Gregorian calendar for the Buddhist and Persian locales", () => {
        expect(getLocaleDatePattern({ locale: "th-TH" })).toBe("dd/MM/yyyy");
        expect(getLocaleDatePattern({ locale: "fa-IR" })).toBe("yyyy/MM/dd");
    });

    it("keeps a literal suffix, so formatDate can write the pattern", () => {
        const pattern = getLocaleDatePattern({ locale: "bg" });

        // Intl versions differ in the kind of space before the suffix.
        expect(pattern).toMatch(/^dd\.MM\.yyyy\sг\.$/u);
        expect(
            formatDate({
                date: "2000-11-26T00:00:00Z",
                pattern,
                timeZone: "UTC",
            }),
        ).toBe(pattern.replace("dd.MM.yyyy", "26.11.2000"));
    });

    it("throws for a bad locale", () => {
        expect(() => getLocaleDatePattern({ locale: "not a tag" })).toThrow(
            RangeError,
        );
    });
});
