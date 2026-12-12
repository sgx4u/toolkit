import { describe, expect, it } from "vitest";
import { listBusinessDaysInInterval } from "../index.js";

function iso(dates: readonly Date[] | undefined): string[] {
    return (dates ?? []).map((date) => date.toISOString());
}

describe("listBusinessDaysInInterval", () => {
    it("lists weekday starts and skips the default weekend", () => {
        const utc = { timeZone: "UTC" };

        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("2026-11-27T00:00:00Z"),
                    end: new Date("2026-11-30T00:00:00Z"),
                    ...utc,
                }),
            ),
        ).toEqual(["2026-11-27T00:00:00.000Z"]);
        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("2026-11-27T15:00:00Z"),
                    end: new Date("2026-11-28T01:00:00Z"),
                    ...utc,
                }),
            ),
        ).toEqual(["2026-11-27T00:00:00.000Z"]);
        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-28T00:00:00Z"),
                end: new Date("2026-11-30T00:00:00Z"),
                ...utc,
            }),
        ).toEqual([]);
        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("2026-11-26T00:00:00Z"),
                    end: new Date("2026-12-01T00:00:00Z"),
                    ...utc,
                }),
            ),
        ).toEqual([
            "2026-11-26T00:00:00.000Z",
            "2026-11-27T00:00:00.000Z",
            "2026-11-30T00:00:00.000Z",
        ]);
    });

    it("includes leap day and the year bounds when they are business days", () => {
        const utc = { timeZone: "UTC" };

        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("2024-02-29T00:00:00Z"),
                    end: new Date("2024-03-02T00:00:00Z"),
                    ...utc,
                }),
            ),
        ).toEqual(["2024-02-29T00:00:00.000Z", "2024-03-01T00:00:00.000Z"]);
        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("2023-02-28T00:00:00Z"),
                    end: new Date("2023-03-02T00:00:00Z"),
                    ...utc,
                }),
            ),
        ).toEqual(["2023-02-28T00:00:00.000Z", "2023-03-01T00:00:00.000Z"]);
        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("0000-01-01T00:00:00Z"),
                    end: new Date("0000-01-04T00:00:00Z"),
                    ...utc,
                }),
            ),
        ).toEqual(["0000-01-03T00:00:00.000Z"]);
        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("9999-12-31T00:00:00Z"),
                    end: new Date("9999-12-31T12:00:00Z"),
                    ...utc,
                }),
            ),
        ).toEqual(["9999-12-31T00:00:00.000Z"]);
    });

    it("returns nothing for an empty interval, at midnight or at noon", () => {
        const utc = { timeZone: "UTC" };
        const noon = new Date("2026-11-26T12:00:00Z");

        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-11-26T00:00:00Z"),
                ...utc,
            }),
        ).toEqual([]);
        expect(
            listBusinessDaysInInterval({ start: noon, end: noon, ...utc }),
        ).toEqual([]);
        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-28T12:00:00Z"),
                end: new Date("2026-11-28T12:00:00Z"),
                ...utc,
            }),
        ).toEqual([]);
    });

    it("returns nothing when no weekday is a working day", () => {
        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-12-01T00:00:00Z"),
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });

    it("drops holidays and can treat Saturday as a business day", () => {
        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-11-28T00:00:00Z"),
                ...{ timeZone: "UTC", holidays: ["2026-11-26"] },
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-11-27T00:00:00.000Z"]);
        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-27T00:00:00Z"),
                end: new Date("2026-11-30T00:00:00Z"),
                ...{ timeZone: "UTC", workingDays: [2, 3, 4, 5, 6] },
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-11-27T00:00:00.000Z", "2026-11-28T00:00:00.000Z"]);
    });

    it("uses local midnights across daylight saving", () => {
        expect(
            listBusinessDaysInInterval({
                start: new Date("2024-03-08T05:00:00Z"),
                end: new Date("2024-03-12T04:00:00Z"),
                ...{ timeZone: "America/New_York" },
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-03-08T05:00:00.000Z", "2024-03-11T04:00:00.000Z"]);
        expect(
            listBusinessDaysInInterval({
                start: new Date("2024-09-06T04:00:00Z"),
                end: new Date("2024-09-10T03:00:00Z"),
                ...{ timeZone: "America/Santiago" },
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-09-06T04:00:00.000Z", "2024-09-09T03:00:00.000Z"]);
    });

    it("returns undefined for an interval that is not usable and throws for a bad time zone", () => {
        expect(
            listBusinessDaysInInterval({
                start: new Date("2026-11-28T00:00:00Z"),
                end: new Date("2026-11-27T00:00:00Z"),
                ...{ timeZone: "UTC" },
            }),
        ).toBeUndefined();
        expect(
            listBusinessDaysInInterval({
                ...(null as unknown as { start: Date; end: Date }),
            }),
        ).toBeUndefined();
        expect(() =>
            listBusinessDaysInInterval({
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-11-27T00:00:00Z"),
                ...{ timeZone: "Mars/Base" },
            }),
        ).toThrow(RangeError);
    });

    it("keeps the real midnight after a skipped midnight", () => {
        expect(
            iso(
                listBusinessDaysInInterval({
                    start: new Date("1991-10-20T03:00:00.000Z"),
                    end: new Date("1991-10-22T02:00:00.000Z"),
                    workingDays: [1, 2, 3, 4, 5, 6, 7],
                    timeZone: "America/Sao_Paulo",
                }),
            ),
        ).toEqual(["1991-10-20T03:00:00.000Z", "1991-10-21T02:00:00.000Z"]);
    });
});

describe("listBusinessDaysInInterval size limit", () => {
    it("throws when the result would exceed one hundred thousand business days", () => {
        expect(() =>
            listBusinessDaysInInterval({
                start: new Date("1700-01-01T00:00:00Z"),
                end: new Date("2000-01-01T00:00:00Z"),
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    }, 30_000);
});

describe("listBusinessDaysInInterval zones, junk, and huge ranges", () => {
    it("reads date-only strings in the given zone", () => {
        expect(
            listBusinessDaysInInterval({
                start: "2026-11-26",
                end: "2026-11-28",
                timeZone: "Asia/Tokyo",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-11-25T15:00:00.000Z", "2026-11-26T15:00:00.000Z"]);
    });

    it("throws a package error for a junk holiday", () => {
        expect(() =>
            listBusinessDaysInInterval({
                start: 0,
                end: 1e9,
                holidays: [null as never],
                timeZone: "UTC",
            }),
        ).toThrow(
            'listBusinessDaysInInterval: expected "holidays[0]" to be a date or { date, name? }, but received null.',
        );
    });

    it("rejects a huge range at once", () => {
        const started = performance.now();

        expect(() =>
            listBusinessDaysInInterval({
                start: -8.64e15,
                end: 8.64e15,
                timeZone: "America/New_York",
            }),
        ).toThrow(RangeError);
        expect(performance.now() - started).toBeLessThan(100);
    });
});
