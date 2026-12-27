import { describe, expect, it } from "vitest";
import { isBusinessDay } from "../is-business-day/is-business-day.js";
import { listBusinessDaysInInterval } from "../list-business-days-in-interval/list-business-days-in-interval.js";
import { parseIsoDate } from "../parse-iso-date/parse-iso-date.js";
import { getNthBusinessDayOfMonth } from "./get-nth-business-day-of-month.js";

describe("getNthBusinessDayOfMonth", () => {
    it("returns the first and last business day of November 2026", () => {
        expect(
            getNthBusinessDayOfMonth({
                date: "2026-11-26T12:00:00Z",
                occurrence: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-02T00:00:00.000Z");
        expect(
            getNthBusinessDayOfMonth({
                date: "2026-11-26T12:00:00Z",
                occurrence: -1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-30T00:00:00.000Z");
    });

    it("skips a holiday and matches the listed business days of the month", () => {
        const listed = listBusinessDaysInInterval({
            start: "2026-11-01",
            end: "2026-12-01",
            timeZone: "UTC",
            holidays: ["2026-11-02"],
        });
        expect(
            getNthBusinessDayOfMonth({
                date: "2026-11-15",
                occurrence: 1,
                timeZone: "UTC",
                holidays: ["2026-11-02"],
            })?.toISOString(),
        ).toBe(listed?.[0]?.toISOString());
        expect(
            getNthBusinessDayOfMonth({
                date: "2026-11-15",
                occurrence: listed?.length ?? 0,
                timeZone: "UTC",
                holidays: ["2026-11-02"],
            })?.toISOString(),
        ).toBe(listed?.[listed.length - 1]?.toISOString());
        expect(
            getNthBusinessDayOfMonth({
                date: "2026-11-15",
                occurrence: (listed?.length ?? 0) + 1,
                timeZone: "UTC",
                holidays: ["2026-11-02"],
            }),
        ).toBeUndefined();
    });

    it("returns undefined for occurrence 0", () => {
        expect(
            getNthBusinessDayOfMonth({
                date: "2026-11-26",
                occurrence: 0,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it.each([
        { timeZone: "America/Sao_Paulo", date: "2018-11-15" },
        { timeZone: "Pacific/Apia", date: "2011-12-15" },
        { timeZone: "Asia/Kolkata", date: "2024-02-29" },
        { timeZone: "UTC", date: "2026-11-15", workingDays: [7, 1, 2, 3, 4] },
    ] as const)("matches the days isBusinessDay accepts for %j", (options) => {
        const expected: string[] = [];
        const [year, month] = options.date.split("-");
        for (let day = 1; day <= 31; day += 1) {
            const date = `${year}-${month}-${String(day).padStart(2, "0")}`;
            const start = parseIsoDate({
                value: date,
                timeZone: options.timeZone,
            });
            if (start === undefined) continue;
            if (isBusinessDay({ ...options, date: start })) {
                expected.push(start.toISOString());
            }
        }

        const found = expected.map((_, index) =>
            getNthBusinessDayOfMonth({
                ...options,
                occurrence: index + 1,
            })?.toISOString(),
        );
        const fromTheEnd = expected.map((_, index) =>
            getNthBusinessDayOfMonth({
                ...options,
                occurrence: index - expected.length,
            })?.toISOString(),
        );

        expect(expected.length).toBeGreaterThan(18);
        expect(found).toEqual(expected);
        expect(fromTheEnd).toEqual(expected);
    });

    it.each([
        { date: "2026-11-26", occurrence: 1.5 },
        { date: "2026-11-26", occurrence: Number.NaN },
        { date: "2026-11-26", occurrence: -22 },
        { date: "not a date", occurrence: 1 },
        { date: "2026-11-26", occurrence: 1, timeZone: "Mars/Base" },
    ])("returns undefined for %j", (input) => {
        expect(
            getNthBusinessDayOfMonth({ timeZone: "UTC", ...input }),
        ).toBeUndefined();
    });

    it("gives no error at the ends of the range of Date", () => {
        for (const date of [8.64e15, -8.64e15]) {
            for (const occurrence of [1, -1]) {
                expect(() =>
                    getNthBusinessDayOfMonth({
                        date,
                        occurrence,
                        timeZone: "UTC",
                    }),
                ).not.toThrow();
            }
        }
    });
});

describe("getNthBusinessDayOfMonth in a zone that skipped a day", () => {
    it("does not count the skipped day", () => {
        expect(
            getNthBusinessDayOfMonth({
                date: "2011-12-15T12:00:00Z",
                occurrence: 30,
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ).toBe("2011-12-30T10:00:00.000Z");
    });
});
