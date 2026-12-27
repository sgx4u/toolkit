import { describe, expect, it } from "vitest";
import { getIsoWeekYear } from "../get-iso-week-year/get-iso-week-year.js";
import { getWeekOfYear } from "../get-week-of-year/get-week-of-year.js";
import { getWeekYear } from "./get-week-year.js";

const dayMilliseconds = 86_400_000;
const weekdays = [1, 2, 3, 4, 5, 6, 7] as const;

describe("getWeekYear", () => {
    it("matches every documented example", () => {
        expect(
            getWeekYear({
                date: "2026-12-31T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 4,
            }),
        ).toBe(2026);
        expect(
            getWeekYear({
                date: "2025-12-31T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 4,
            }),
        ).toBe(2026);
        expect(
            getWeekYear({
                date: "2023-01-01T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 4,
            }),
        ).toBe(2022);
    });

    it("equals getIsoWeekYear on a fixed grid of days from 1999 to 2001", () => {
        for (
            let time = Date.UTC(1999, 11, 20);
            time <= Date.UTC(2001, 0, 15);
            time += dayMilliseconds
        ) {
            const date = new Date(time);
            expect(
                getWeekYear({
                    date,
                    timeZone: "UTC",
                    weekStartsOn: 1,
                    minimumDaysInFirstWeek: 4,
                }),
            ).toBe(getIsoWeekYear({ date, timeZone: "UTC" }));
        }
    });

    it("names each day's week once and in order for every week rule", () => {
        for (const weekStartsOn of weekdays) {
            for (const minimumDaysInFirstWeek of weekdays) {
                const rule = {
                    timeZone: "UTC" as const,
                    weekStartsOn,
                    minimumDaysInFirstWeek,
                };
                const seen = new Set<string>();
                let previous: { year: number; week: number } | undefined;
                let daysInWeek = 0;
                for (
                    let time = Date.UTC(2024, 11, 1);
                    time <= Date.UTC(2026, 0, 31);
                    time += dayMilliseconds
                ) {
                    const date = new Date(time);
                    const year = getWeekYear({ date, ...rule }) as number;
                    const week = getWeekOfYear({ date, ...rule }) as number;
                    if (previous === undefined) {
                        daysInWeek = 1;
                        seen.add(`${year}-${week}`);
                    } else if (
                        year === previous.year &&
                        week === previous.week
                    ) {
                        daysInWeek += 1;
                    } else {
                        if (seen.size > 1) expect(daysInWeek).toBe(7);
                        const next =
                            (year === previous.year &&
                                week === previous.week + 1) ||
                            (year === previous.year + 1 && week === 1);
                        expect(next).toBe(true);
                        expect(seen.has(`${year}-${week}`)).toBe(false);
                        seen.add(`${year}-${week}`);
                        daysInWeek = 1;
                    }
                    previous = { year, week };
                }
            }
        }
    });

    it("moves the last days of December and the first days of January", () => {
        const rule = {
            timeZone: "UTC" as const,
            weekStartsOn: 1 as const,
            minimumDaysInFirstWeek: 4,
        };
        expect(
            getWeekYear({
                date: "2025-12-31T00:00:00Z",
                timeZone: "UTC",
                weekStartsOn: 7,
                minimumDaysInFirstWeek: 1,
            }),
        ).toBe(2026);
        expect(getWeekYear({ date: "2025-12-31T00:00:00Z", ...rule })).toBe(
            2026,
        );
        expect(getWeekYear("2023-01-01T00:00:00Z")).toBe(
            getWeekYear({
                date: "2023-01-01T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("reads the date in the time zone", () => {
        const rule = { weekStartsOn: 1 as const, minimumDaysInFirstWeek: 4 };
        const date = "2024-01-01T04:00:00Z";
        expect(getWeekYear({ date, timeZone: "UTC", ...rule })).toBe(2024);
        expect(
            getWeekYear({ date, timeZone: "America/New_York", ...rule }),
        ).toBe(2023);
    });

    it("returns undefined for a date that is not real or a bad minimum", () => {
        expect(getWeekYear({ date: "nope", timeZone: "UTC" })).toBeUndefined();
        expect(
            getWeekYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                minimumDaysInFirstWeek: 8,
            }),
        ).toBeUndefined();
        expect(
            getWeekYear({
                date: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2026-01-01T00:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({
            date,
            timeZone: "UTC",
            weekStartsOn: 1 as const,
            minimumDaysInFirstWeek: 4,
        });

        expect(getWeekYear(input)).toBe(2026);
        expect(date.getTime()).toBe(time);
    });
});
