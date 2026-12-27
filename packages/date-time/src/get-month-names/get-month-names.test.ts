import { describe, expect, it } from "vitest";
import { getMonthNames } from "./get-month-names.js";

describe("getMonthNames", () => {
    it("lists English, short, and German names", () => {
        expect(getMonthNames({ locale: "en-US" })?.[0]).toBe("January");
        expect(getMonthNames({ locale: "en-US", width: "short" })?.[0]).toBe(
            "Jan",
        );
        expect(getMonthNames({ locale: "de" })?.[0]).toBe("Januar");
        expect(getMonthNames({ locale: "en-US" })).toHaveLength(12);
        expect(getMonthNames()?.[0]).toBe(getMonthNames({})?.[0]);
    });

    it("returns the format month name when context is format", () => {
        expect(
            getMonthNames({ locale: "cs", context: "standalone" })?.[0],
        ).toBe("leden");
        expect(getMonthNames({ locale: "cs", context: "format" })?.[0]).toBe(
            "ledna",
        );
    });

    it("returns Gregorian names and the standalone name when the locale writes a number", () => {
        expect(getMonthNames({ locale: "th-TH" })?.slice(0, 2)).toEqual([
            "มกราคม",
            "กุมภาพันธ์",
        ]);
        expect(
            getMonthNames({
                locale: "ja",
                width: "short",
                context: "format",
            })?.[0],
        ).toBe("1月");
    });

    it("returns undefined for a locale the runtime rejects", () => {
        expect(getMonthNames({ locale: "not a tag" })).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({ locale: "en-US" });
        expect(getMonthNames(input)?.[0]).toBe("January");
        expect(input).toEqual({ locale: "en-US" });
    });
});
