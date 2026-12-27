import { describe, expect, it } from "vitest";
import { formatDate } from "../format-date/format-date.js";
import { getLocaleDatePattern } from "./get-locale-date-pattern.js";

describe("getLocaleDatePattern", () => {
    it.each([
        { locale: "en-US", expected: "MM/dd/yyyy" },
        { locale: "en-GB", expected: "dd/MM/yyyy" },
        { locale: "de", expected: "dd.MM.yyyy" },
        { locale: "ja", expected: "yyyy/MM/dd" },
        { locale: "th-TH", expected: "dd/MM/yyyy" },
    ])("returns $expected for $locale", ({ locale, expected }) => {
        expect(getLocaleDatePattern({ locale })).toBe(expected);
    });

    it("keeps a literal suffix, so formatDate can write the pattern", () => {
        const pattern = getLocaleDatePattern({ locale: "bg" });
        expect(pattern).toMatch(/^dd\.MM\.yyyy\sг\.$/u);
        expect(
            formatDate({
                date: "2000-11-26T00:00:00Z",
                pattern: pattern as string,
                timeZone: "UTC",
            }),
        ).toBe((pattern as string).replace("dd.MM.yyyy", "26.11.2000"));
    });

    it("uses the runtime default locale when locale is omitted", () => {
        expect(getLocaleDatePattern()).toBe(getLocaleDatePattern({}));
    });

    it("returns undefined for a bad locale", () => {
        expect(getLocaleDatePattern({ locale: "not a tag" })).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({ locale: "en-US" });
        expect(getLocaleDatePattern(input)).toBe("MM/dd/yyyy");
        expect(input).toEqual({ locale: "en-US" });
    });
});
