import { describe, expect, it } from "vitest";
import { parseIsoDate } from "./parse-iso-date.js";

describe("parseIsoDate", () => {
    it("reads midnight in the requested zone", () => {
        expect(
            parseIsoDate({
                value: "2026-11-26",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseIsoDate({
                value: "2026-11-26",
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-25T18:30:00.000Z");
        expect(
            parseIsoDate({
                value: "2024-07-15",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-07-15T04:00:00.000Z");
        expect(
            parseIsoDate({
                value: "2024-09-08",
                timeZone: "America/Santiago",
            })?.toISOString(),
        ).toBe("2024-09-08T04:00:00.000Z");
        expect(parseIsoDate("2026-11-26")?.getTime()).toBe(
            parseIsoDate({
                value: "2026-11-26",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            })?.getTime(),
        );
    });

    it("accepts leap day and rejects impossible days and unmatched text", () => {
        expect(
            parseIsoDate({
                value: "2024-02-29",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
        expect(
            parseIsoDate({ value: "2024-02-30", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseIsoDate({ value: "2026-11-26T00:00:00Z", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseIsoDate({ value: "2026-11-26", timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("reads an expanded year and rejects a day outside the Date range", () => {
        expect(
            parseIsoDate({
                value: "+012345-06-07",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("+012345-06-07T00:00:00.000Z");
        expect(
            parseIsoDate({ value: "-000000-06-07", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseIsoDate({ value: "+275760-09-14", timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("fails fast on a long hostile input", () => {
        const started = Date.now();
        expect(
            parseIsoDate({ value: "9".repeat(50_000), timeZone: "UTC" }),
        ).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            value: "2026-11-26",
            timeZone: "UTC",
        });
        expect(parseIsoDate(input)?.toISOString()).toBe(
            "2026-11-26T00:00:00.000Z",
        );
        expect(input).toEqual({ value: "2026-11-26", timeZone: "UTC" });
    });
});
