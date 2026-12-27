import { describe, expect, it } from "vitest";
import { createDate } from "./create-date.js";
import { getDateParts } from "../get-date-parts/get-date-parts.js";

describe("createDate", () => {
    it("matches every example", () => {
        expect(
            createDate({
                year: 2026,
                month: 11,
                day: 26,
                hour: 9,
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-26T03:30:00.000Z");
        expect(createDate({ year: 2026, timeZone: "UTC" })?.toISOString()).toBe(
            "2026-01-01T00:00:00.000Z",
        );
        expect(
            createDate({ year: 2024, month: 2, day: 30, timeZone: "UTC" }),
        ).toBeUndefined();
        const bare = createDate(2026);
        const parts = getDateParts({ date: bare! });
        expect(parts?.year).toBe(2026);
        expect(parts?.month).toBe(1);
        expect(parts?.day).toBe(1);
        expect(parts?.hour).toBe(0);
    });

    it("resolves a New York gap and overlap", () => {
        const gap = {
            year: 2024,
            month: 3,
            day: 10,
            hour: 2,
            minute: 30,
        };
        const overlap = {
            year: 2024,
            month: 11,
            day: 3,
            hour: 1,
            minute: 30,
        };

        expect(
            createDate({
                ...gap,
                timeZone: "America/New_York",
                disambiguation: "compatible",
            })?.toISOString(),
        ).toBe("2024-03-10T07:30:00.000Z");
        expect(
            createDate({
                ...gap,
                timeZone: "America/New_York",
                disambiguation: "earlier",
            })?.toISOString(),
        ).toBe("2024-03-10T06:30:00.000Z");
        expect(
            createDate({
                ...gap,
                timeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
        expect(
            createDate({
                ...overlap,
                timeZone: "America/New_York",
                disambiguation: "later",
            })?.toISOString(),
        ).toBe("2024-11-03T06:30:00.000Z");
        expect(
            createDate({
                ...overlap,
                timeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for unusable parts or an unusable zone", () => {
        expect(
            createDate({ year: 2024, month: 2, day: 30, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            createDate({ year: 2024, month: 13, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(createDate({ year: 2024.5, timeZone: "UTC" })).toBeUndefined();
        expect(
            createDate({ year: 2024, timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            year: 2026,
            month: 11,
            day: 26,
            timeZone: "UTC",
        });

        expect(createDate(input)?.toISOString()).toBe(
            "2026-11-26T00:00:00.000Z",
        );
        expect(input).toEqual({
            year: 2026,
            month: 11,
            day: 26,
            timeZone: "UTC",
        });
    });
});
