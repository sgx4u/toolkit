import { describe, expect, it } from "vitest";
import { formatHTTPDate } from "../index.js";

describe("formatHTTPDate", () => {
    it("writes an IMF-fixdate in GMT", () => {
        expect(formatHTTPDate("2026-11-26T22:00:00.000Z")).toBe(
            "Thu, 26 Nov 2026 22:00:00 GMT",
        );
    });

    it("writes leap day and the first second of the next year without rounding milliseconds up", () => {
        expect(formatHTTPDate("2024-02-29T00:00:00.000Z")).toBe(
            "Thu, 29 Feb 2024 00:00:00 GMT",
        );
        expect(formatHTTPDate("2024-02-29T23:59:59.999Z")).toBe(
            "Thu, 29 Feb 2024 23:59:59 GMT",
        );
        expect(formatHTTPDate("2025-01-01T00:00:00.000Z")).toBe(
            "Wed, 01 Jan 2025 00:00:00 GMT",
        );
    });

    it("returns undefined for text that is not a date and an invalid Date", () => {
        expect(formatHTTPDate("nope")).toBeUndefined();
        expect(formatHTTPDate(new Date(Number.NaN))).toBeUndefined();
    });
});

describe("formatHTTPDate years", () => {
    it("returns undefined outside 0 through 9999", () => {
        expect(
            formatHTTPDate(new Date(Date.UTC(0, 0, 1)).setUTCFullYear(10000)),
        ).toBeUndefined();
        expect(
            formatHTTPDate(new Date(Date.UTC(0, 0, 1)).setUTCFullYear(-1)),
        ).toBeUndefined();
        expect(
            formatHTTPDate(new Date(Date.UTC(0, 0, 1)).setUTCFullYear(9999)),
        ).toBe("Fri, 01 Jan 9999 00:00:00 GMT");
    });
});
