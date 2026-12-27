import { describe, expect, it } from "vitest";
import { formatHttpDate } from "./format-http-date.js";

describe("formatHttpDate", () => {
    it("writes an IMF-fixdate in GMT", () => {
        expect(formatHttpDate("2026-11-26T22:00:00.000Z")).toBe(
            "Thu, 26 Nov 2026 22:00:00 GMT",
        );
        expect(formatHttpDate("2024-02-29T00:00:00.000Z")).toBe(
            "Thu, 29 Feb 2024 00:00:00 GMT",
        );
        expect(formatHttpDate("2024-02-29T23:59:59.999Z")).toBe(
            "Thu, 29 Feb 2024 23:59:59 GMT",
        );
        expect(formatHttpDate("2025-01-01T00:00:00.000Z")).toBe(
            "Wed, 01 Jan 2025 00:00:00 GMT",
        );
    });

    it("returns undefined for text that is not a date, an invalid Date, or a year outside 0 through 9999", () => {
        expect(formatHttpDate("nope")).toBeUndefined();
        expect(formatHttpDate(new Date(Number.NaN))).toBeUndefined();
        expect(
            formatHttpDate(new Date(Date.UTC(0, 0, 1)).setUTCFullYear(10000)),
        ).toBeUndefined();
        expect(
            formatHttpDate(new Date(Date.UTC(0, 0, 1)).setUTCFullYear(-1)),
        ).toBeUndefined();
        expect(
            formatHttpDate(new Date(Date.UTC(0, 0, 1)).setUTCFullYear(9999)),
        ).toBe("Fri, 01 Jan 9999 00:00:00 GMT");
    });

    it("does not mutate a Date", () => {
        const date = new Date("2026-11-26T22:00:00.000Z");
        const time = date.getTime();
        expect(formatHttpDate(date)).toBe("Thu, 26 Nov 2026 22:00:00 GMT");
        expect(date.getTime()).toBe(time);
    });
});
