import { describe, expect, it } from "vitest";
import { formatDateWithStyle } from "../index.js";

describe("formatDateWithStyle", () => {
    it("uses a medium date when no style is set", () => {
        expect(
            formatDateWithStyle({
                date: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBe("Nov 26, 2026");
        expect(
            formatDateWithStyle({
                date: "2024-02-29T00:00:00Z",
                timeZone: "UTC",
                locale: "en-US",
                dateStyle: "medium",
            }),
        ).toBe("Feb 29, 2024");
    });

    it("formats the India new year and omits the date when only a time style is set", () => {
        expect(
            formatDateWithStyle({
                date: "2024-12-31T22:00:00Z",
                timeZone: "Asia/Kolkata",
                locale: "en-US",
            }),
        ).toBe("Jan 1, 2025");
        expect(
            formatDateWithStyle({
                date: "2024-03-10T06:30:00Z",
                timeZone: "America/New_York",
                locale: "en-US",
                timeStyle: "short",
            }),
        ).toBe("1:30 AM");
    });

    it("shows the skipped spring-forward hour and both names of the fall-back hour", () => {
        const zone = {
            timeZone: "America/New_York",
            locale: "en-US",
            timeStyle: "short" as const,
        };
        expect(
            formatDateWithStyle({ date: "2024-03-10T06:30:00.000Z", ...zone }),
        ).toBe("1:30 AM");
        expect(
            formatDateWithStyle({ date: "2024-03-10T07:30:00.000Z", ...zone }),
        ).toBe("3:30 AM");
        const named = {
            timeZone: "America/New_York",
            locale: "en-US",
            dateStyle: "short" as const,
            timeStyle: "long" as const,
        };
        expect(
            formatDateWithStyle({ date: "2024-11-03T05:30:00.000Z", ...named }),
        ).toBe("11/3/24, 1:30:00 AM EDT");
        expect(
            formatDateWithStyle({ date: "2024-11-03T06:30:00.000Z", ...named }),
        ).toBe("11/3/24, 1:30:00 AM EST");
    });

    it("rejects a date that does not parse", () => {
        expect(
            formatDateWithStyle({
                date: "nope",
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBeUndefined();
    });
});

describe("formatDateWithStyle calendar, numbering system, and hour cycle", () => {
    it("passes the extra options to Intl", () => {
        expect(
            formatDateWithStyle({
                date: "2026-11-26T15:05:00Z",
                locale: "en-US",
                timeZone: "UTC",
                dateStyle: "short",
                timeStyle: "short",
                calendar: "gregory",
                numberingSystem: "latn",
                hourCycle: "h23",
            }),
        ).toBe("11/26/26, 15:05");
    });
});

describe("formatDateWithStyle calendar and option checks", () => {
    const date = "2026-11-26T09:05:07Z";

    it("uses the Gregorian calendar unless the caller names another", () => {
        expect(
            formatDateWithStyle({
                date,
                locale: "th-TH",
                timeZone: "UTC",
                dateStyle: "long",
            }),
        ).toBe("26 พฤศจิกายน ค.ศ. 2026");
        expect(
            formatDateWithStyle({
                date,
                locale: "th-TH",
                timeZone: "UTC",
                dateStyle: "long",
                calendar: "buddhist",
            }),
        ).toBe("26 พฤศจิกายน 2569");
    });

    it.each([
        { option: "dateStyle", value: "huge", error: RangeError },
        { option: "timeStyle", value: "huge", error: RangeError },
        { option: "hourCycle", value: "h99", error: RangeError },
        { option: "calendar", value: "notacalendar", error: RangeError },
        { option: "calendar", value: "x", error: RangeError },
        { option: "numberingSystem", value: "nope", error: RangeError },
        { option: "dateStyle", value: 3, error: TypeError },
        { option: "calendar", value: 3, error: TypeError },
    ])(
        "throws a package error for $option $value",
        ({ option, value, error }) => {
            expect(() =>
                formatDateWithStyle({
                    date,
                    timeZone: "UTC",
                    [option]: value,
                } as never),
            ).toThrow(error);
            expect(() =>
                formatDateWithStyle({
                    date,
                    timeZone: "UTC",
                    [option]: value,
                } as never),
            ).toThrow(`formatDateWithStyle: expected "${option}"`);
        },
    );

    it("accepts a calendar alias and a numbering system", () => {
        expect(
            formatDateWithStyle({
                date,
                locale: "en-US",
                timeZone: "UTC",
                calendar: "islamicc",
                numberingSystem: "arab",
            }),
        ).toBeDefined();
    });

    it("reports a bad option even when the date is not usable", () => {
        expect(() =>
            formatDateWithStyle({ date: "nope", locale: "not a tag" }),
        ).toThrow('formatDateWithStyle: expected "locale"');
        expect(() =>
            formatDateWithStyle({ date: "nope", dateStyle: "x" as never }),
        ).toThrow(RangeError);
    });
});
