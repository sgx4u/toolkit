import { describe, expect, it } from "vitest";
import {
    firstDayOfLocaleWeek,
    isoWeekOfDate,
    isoWeeksInYear,
    stepToWeekday,
    weekOfDate,
    weekOfMonth,
} from "./week.util.js";

describe("week helpers", () => {
    it("counts ISO weeks and the week of a month", () => {
        expect(isoWeeksInYear(2020)).toBe(53);
        expect(isoWeeksInYear(2021)).toBe(52);
        expect(isoWeekOfDate({ year: 2026, month: 1, day: 1 })).toEqual({
            week: 1,
            weekYear: 2026,
        });
        expect(
            weekOfMonth({
                year: 2026,
                month: 11,
                day: 26,
                weekStartsOn: 1,
            }),
        ).toBe(5);
        expect(
            weekOfDate({
                year: 2026,
                month: 1,
                day: 1,
                weekStartsOn: 1,
                minimumDaysInFirstWeek: 4,
            }).week,
        ).toBe(1);
    });

    it("reads the first day of a locale's week, including a region override", () => {
        expect(firstDayOfLocaleWeek("en-US")).toBe(7);
        expect(firstDayOfLocaleWeek("de")).toBe(1);
        expect(firstDayOfLocaleWeek("ar-EG")).toBe(6);
        expect(firstDayOfLocaleWeek("en-US-u-rg-gbzzzz")).toBe(1);
        expect(firstDayOfLocaleWeek()).toBeGreaterThan(0);
    });

    it("starts the week on Monday when the runtime has no week data", () => {
        // Node 24 has the data under both names, later versions under one.
        const names = ["getWeekInfo", "weekInfo"];
        const { prototype } = Intl.Locale;
        const descriptors = names.map((name) =>
            Object.getOwnPropertyDescriptor(prototype, name),
        );
        for (const name of names) Reflect.deleteProperty(prototype, name);
        try {
            expect(firstDayOfLocaleWeek("en-US")).toBe(1);
        } finally {
            for (const [index, descriptor] of descriptors.entries()) {
                if (descriptor === undefined) continue;
                Object.defineProperty(prototype, names[index]!, descriptor);
            }
        }
    });

    it("steps to the next and previous weekday", () => {
        expect(
            stepToWeekday({
                weekdayArguments: {
                    date: "2026-11-26T15:00:00Z",
                    weekday: 1,
                    timeZone: "UTC",
                },
                direction: 1,
            })?.toISOString(),
        ).toBe("2026-11-30T00:00:00.000Z");
        expect(
            stepToWeekday({
                weekdayArguments: {
                    date: "2026-11-26T15:00:00Z",
                    weekday: 1,
                    timeZone: "UTC",
                },
                direction: -1,
            })?.toISOString(),
        ).toBe("2026-11-23T00:00:00.000Z");
    });
});
