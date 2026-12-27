import { describe, expect, it } from "vitest";
import { parseRfc2822Date } from "./parse-rfc2822-date.js";

describe("parseRfc2822Date", () => {
    it("parses a numeric offset, with the weekday and seconds optional", () => {
        expect(
            parseRfc2822Date("Thu, 26 Nov 2026 03:30:00 +0530")?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(parseRfc2822Date("26 Nov 2026 03:30 +0530")?.toISOString()).toBe(
            "2026-11-25T22:00:00.000Z",
        );
        expect(
            parseRfc2822Date("26 Nov 2026 12:00:00 EST")?.toISOString(),
        ).toBe("2026-11-26T17:00:00.000Z");
        expect(parseRfc2822Date("30 Feb 2024 00:00:00 GMT")).toBeUndefined();
    });

    it("accepts comments, two-digit years, and obsolete zones", () => {
        expect(
            parseRfc2822Date(
                "Thu, 26 Nov 2026 03:30:00 +0530 (IST)",
            )?.toISOString(),
        ).toBe("2026-11-25T22:00:00.000Z");
        expect(parseRfc2822Date("26 Nov 99 00:00:00 GMT")?.toISOString()).toBe(
            "1999-11-26T00:00:00.000Z",
        );
        expect(
            parseRfc2822Date("1 Jan 123 00:00:00 +0000")?.toISOString(),
        ).toBe("2023-01-01T00:00:00.000Z");
        expect(
            parseRfc2822Date("Thu, 01 Jan 2026 00:00:00 -0000")?.toISOString(),
        ).toBe("2026-01-01T00:00:00.000Z");
    });

    it("returns undefined for text that is not a real email date", () => {
        for (const value of [
            "",
            "not a date",
            "Thu, 26 Nov 2026 00:00:00 Z",
            "Thu, 01 Jan 2026 00:00:60 +0000",
            "Thu, 01 Jan 2026 00:00:00 +0000 (a (b) c)",
            "Fri, 26 Nov 2026 03:30:00 +0530",
        ]) {
            expect(parseRfc2822Date(value)).toBeUndefined();
        }
    });

    it("fails fast on a long hostile input", () => {
        const started = Date.now();
        expect(parseRfc2822Date("(".repeat(50_000))).toBeUndefined();
        expect(parseRfc2822Date(`${" ".repeat(50_000)}x`)).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});

describe("parseRfc2822Date with comments", () => {
    it("skips several in a row", () => {
        expect(
            parseRfc2822Date("26 Nov 2026 00:00:00 GMT (a) (b)")?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });
});
