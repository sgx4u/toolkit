import { describe, expect, it } from "vitest";
import {
    formatDateWithStyle,
    getLocaleHourCycle,
    getMonthNames,
    getWeekdayNames,
} from "../index.js";

describe("locale display", () => {
    it("formats a medium date and lists English month and weekday names", () => {
        expect(
            formatDateWithStyle({
                date: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBe("Nov 26, 2026");
        expect(getMonthNames({ locale: "en-US" })[0]).toBe("January");
        expect(getMonthNames({ locale: "en-US" }))?.toHaveLength(12);
        expect(getWeekdayNames({ locale: "en-US" })[0]).toBe("Monday");
        expect(getWeekdayNames({ locale: "en-US", startsOn: 7 })[0]).toBe(
            "Sunday",
        );
        expect(getLocaleHourCycle("en-US")).toBe("h12");
    });
});

describe("getMonthNames invalid width", () => {
    it("throws a RangeError for an unknown width", () => {
        expect(() =>
            getMonthNames({ locale: "en-US", width: "wide" as never }),
        ).toThrow(RangeError);
    });

    it("throws a RangeError for an unknown context", () => {
        expect(() =>
            getMonthNames({ locale: "en-US", context: "genitive" as never }),
        ).toThrow(RangeError);
    });
});

describe("getMonthNames context", () => {
    it("returns the format month name when context is format", () => {
        expect(getMonthNames({ locale: "cs", context: "standalone" })[0]).toBe(
            "leden",
        );
        expect(getMonthNames({ locale: "cs", context: "format" })[0]).toBe(
            "ledna",
        );
    });
});

describe("getMonthNames and getWeekdayNames calendar and locale", () => {
    it("returns Gregorian names for locales whose default calendar is not", () => {
        expect(getMonthNames({ locale: "th-TH" }).slice(0, 2)).toEqual([
            "มกราคม",
            "กุมภาพันธ์",
        ]);
        expect(getMonthNames({ locale: "fa-IR" })[0]).toBe("ژانویه");
        expect(getMonthNames({ locale: "fa-IR", context: "format" })[0]).toBe(
            "ژانویه",
        );
        expect(getWeekdayNames({ locale: "fa-IR" }).slice(0, 2)).toEqual([
            "دوشنبه",
            "سه‌شنبه",
        ]);
    });

    it("throws a RangeError naming the function for a bad locale", () => {
        expect(() => getMonthNames({ locale: "not a tag" })).toThrow(
            'getMonthNames: expected "locale" to be a BCP 47 language tag',
        );
        expect(() => getWeekdayNames({ locale: "not a tag" })).toThrow(
            'getWeekdayNames: expected "locale" to be a BCP 47 language tag',
        );
        expect(() => getMonthNames({ locale: 5 as never })).toThrow(TypeError);
    });
});
