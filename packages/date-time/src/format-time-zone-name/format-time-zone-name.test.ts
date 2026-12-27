import { describe, expect, it } from "vitest";
import { formatTimeZoneName } from "./format-time-zone-name.js";

describe("formatTimeZoneName", () => {
    it("defaults to the long name at the supplied instant", () => {
        expect(
            formatTimeZoneName({
                timeZone: "Asia/Kolkata",
                locale: "en-US",
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe("India Standard Time");
        expect(
            formatTimeZoneName({
                timeZone: "Asia/Kolkata",
                locale: "en-US",
                style: "long",
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe("India Standard Time");
        expect(
            formatTimeZoneName({
                timeZone: "Asia/Kolkata",
                locale: "en-US",
                style: "longOffset",
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe("GMT+05:30");
    });

    it("accepts the zone as a bare value", () => {
        expect(formatTimeZoneName("UTC")).toBe(
            formatTimeZoneName({ timeZone: "UTC" }),
        );
        expect(
            formatTimeZoneName({
                timeZone: "+05:30",
                locale: "en-US",
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe("GMT+05:30");
        expect(
            formatTimeZoneName({
                timeZone: "Asia/Kolkata",
                locale: ["en-US", "en"],
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe("India Standard Time");
    });

    it("switches between standard time and daylight time", () => {
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                at: "2026-01-15T17:00:00Z",
            }),
        ).toBe("Eastern Standard Time");
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                style: "short",
                at: "2026-01-15T17:00:00Z",
            }),
        ).toBe("EST");
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                style: "shortOffset",
                at: "2026-01-15T17:00:00Z",
            }),
        ).toBe("GMT-5");
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                at: "2026-07-01T16:00:00Z",
            }),
        ).toBe("Eastern Daylight Time");
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                style: "short",
                at: "2026-07-01T16:00:00Z",
            }),
        ).toBe("EDT");
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                style: "shortOffset",
                at: "2026-07-01T16:00:00Z",
            }),
        ).toBe("GMT-4");
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                style: "shortGeneric",
                at: "2026-01-15T17:00:00Z",
            }),
        ).toBe("ET");
        expect(
            formatTimeZoneName({
                timeZone: "America/New_York",
                locale: "en-US",
                style: "longGeneric",
                at: "2026-07-01T16:00:00Z",
            }),
        ).toBe("Eastern Time");
    });

    it("returns undefined for an unknown zone, style, locale, or instant", () => {
        expect(formatTimeZoneName({ timeZone: "Mars/Base" })).toBeUndefined();
        expect(
            formatTimeZoneName({
                timeZone: "UTC",
                style: "wide" as never,
                at: 0,
            }),
        ).toBeUndefined();
        expect(
            formatTimeZoneName({ timeZone: "UTC", at: "nope" }),
        ).toBeUndefined();
        expect(
            formatTimeZoneName({ timeZone: "UTC", locale: "not a tag" }),
        ).toBeUndefined();
    });

    it("reads the current name when at is omitted", () => {
        expect(
            typeof formatTimeZoneName({
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBe("string");
    });

    it("does not change a frozen arguments object or its Date", () => {
        const at = new Date("2026-01-01T00:00:00.000Z");
        const timeValue = at.getTime();
        const input = Object.freeze({
            timeZone: "Asia/Kolkata",
            locale: "en-US",
            at,
        });

        expect(formatTimeZoneName(input)).toBe("India Standard Time");
        expect(at.getTime()).toBe(timeValue);
    });
});
