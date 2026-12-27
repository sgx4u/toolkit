import { describe, expect, it } from "vitest";
import { formatRfc2822Date } from "./format-rfc2822-date.js";

describe("formatRfc2822Date", () => {
    it("formats a numeric offset in the requested zone", () => {
        expect(
            formatRfc2822Date({
                date: "2026-11-25T22:00:00.000Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("Thu, 26 Nov 2026 03:30:00 +0530");
        expect(
            formatRfc2822Date({
                date: "2026-07-01T16:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe("Wed, 01 Jul 2026 12:00:00 -0400");
        expect(
            formatRfc2822Date({
                date: "2026-01-15T17:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe("Thu, 15 Jan 2026 12:00:00 -0500");
        expect(
            formatRfc2822Date({
                date: "2024-02-29T23:59:59Z",
                timeZone: "UTC",
            }),
        ).toBe("Thu, 29 Feb 2024 23:59:59 +0000");
        expect(formatRfc2822Date("2026-11-26T00:00:00Z")).toMatch(
            /^Thu, 26 Nov 2026 \d{2}:\d{2}:\d{2} [+-]\d{4}$/,
        );
    });

    it("writes the instant in +0000 when the zone offset has seconds", () => {
        expect(
            formatRfc2822Date({
                date: "1900-01-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("Mon, 01 Jan 1900 00:00:00 +0000");
    });

    it("returns undefined for an unusable date, zone, or year", () => {
        expect(
            formatRfc2822Date({ date: "nope", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            formatRfc2822Date({ date: 0, timeZone: "Mars/Base" }),
        ).toBeUndefined();
        expect(
            formatRfc2822Date({
                date: new Date(Date.UTC(10000, 0, 1)),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            formatRfc2822Date({ date: 8.64e15, timeZone: "Asia/Kolkata" }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object or a Date", () => {
        const date = new Date("2026-11-26T00:00:00Z");
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });
        expect(formatRfc2822Date(input)).toBe(
            "Thu, 26 Nov 2026 00:00:00 +0000",
        );
        expect(date.getTime()).toBe(time);
    });
});
