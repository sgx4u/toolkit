import { describe, expect, it, vi } from "vitest";
import { parseHttpDate } from "./parse-http-date.js";

describe("parseHttpDate", () => {
    it("parses IMF-fixdate, RFC 850, and asctime", () => {
        expect(
            parseHttpDate("Thu, 26 Nov 2026 22:00:00 GMT")?.toISOString(),
        ).toBe("2026-11-26T22:00:00.000Z");
        expect(parseHttpDate("Thu Nov  5 00:00:00 2026")?.toISOString()).toBe(
            "2026-11-05T00:00:00.000Z",
        );
        expect(parseHttpDate("not a date")).toBeUndefined();
        expect(
            parseHttpDate("Thu, 29 Feb 2024 00:00:00 GMT")?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
    });

    it("reads two-digit RFC 850 years from the system clock", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T00:00:00Z"));
        try {
            expect(
                parseHttpDate(
                    "Wednesday, 01-Jan-70 00:00:00 GMT",
                )?.toISOString(),
            ).toBe("2070-01-01T00:00:00.000Z");
            expect(
                parseHttpDate(
                    "Saturday, 01-Jan-77 00:00:00 GMT",
                )?.toISOString(),
            ).toBe("1977-01-01T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined for text that does not match", () => {
        for (const value of [
            "",
            "Fri, 26 Nov 2026 22:00:00 GMT",
            "Thu, 30 Feb 2024 00:00:00 GMT",
            "Thu, 26 Nov 2026 22:00:00 UTC",
        ]) {
            expect(parseHttpDate(value)).toBeUndefined();
        }
    });

    it("fails fast on a long hostile input", () => {
        const started = Date.now();
        expect(parseHttpDate("a".repeat(50_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});
