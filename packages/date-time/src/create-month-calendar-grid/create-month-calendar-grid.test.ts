import { describe, expect, it } from "vitest";
import { createMonthCalendarGrid } from "./create-month-calendar-grid.js";

describe("createMonthCalendarGrid", () => {
    it("matches every documented example", () => {
        expect(
            createMonthCalendarGrid({
                year: 2021,
                month: 2,
                timeZone: "UTC",
                weekStartsOn: 1,
            })?.weeks.length,
        ).toBe(4);
        expect(
            createMonthCalendarGrid({
                year: 2024,
                month: 2,
                timeZone: "UTC",
            })?.weeks.length,
        ).toBe(5);
        expect(
            createMonthCalendarGrid({
                year: 2024,
                month: 2,
                timeZone: "UTC",
                fixedWeekCount: true,
            })?.weeks.length,
        ).toBe(6);
    });

    it("covers February 2021 in four Monday-start weeks", () => {
        const grid = createMonthCalendarGrid({
            year: 2021,
            month: 2,
            timeZone: "UTC",
        });
        expect(grid).toMatchObject({ year: 2021, month: 2 });
        expect(grid?.weeks[0]?.days[0]?.isInMonth).toBe(true);
        expect(grid?.weeks[0]?.days[0]?.date.toISOString()).toBe(
            "2021-02-01T00:00:00.000Z",
        );
    });

    it("includes 29 February 2024 and pads the grid to six weeks when asked", () => {
        const grid = createMonthCalendarGrid({
            year: 2024,
            month: 2,
            timeZone: "UTC",
        });
        const days = grid?.weeks.flatMap((week) => week.days) ?? [];
        expect(days[0]?.date.toISOString()).toBe("2024-01-29T00:00:00.000Z");
        expect(days[0]?.isInMonth).toBe(false);
        expect(
            days.find(
                (day) => day.date.toISOString() === "2024-02-29T00:00:00.000Z",
            )?.isInMonth,
        ).toBe(true);
        const kolkata = createMonthCalendarGrid({
            year: 2024,
            month: 2,
            timeZone: "Asia/Kolkata",
        })
            ?.weeks.flatMap((week) => week.days)
            .filter((day) => day.isInMonth);
        expect(kolkata?.[kolkata.length - 1]?.date.toISOString()).toBe(
            "2024-02-28T18:30:00.000Z",
        );
    });

    it("starts March days at the Eastern offset, including the spring-forward Sunday", () => {
        const days =
            createMonthCalendarGrid({
                year: 2024,
                month: 3,
                timeZone: "America/New_York",
            })?.weeks.flatMap((week) => week.days) ?? [];
        expect(
            days
                .find((day) => day.date.toISOString().startsWith("2024-03-10"))
                ?.date.toISOString(),
        ).toBe("2024-03-10T05:00:00.000Z");
        expect(
            days
                .find((day) => day.date.toISOString().startsWith("2024-03-11"))
                ?.date.toISOString(),
        ).toBe("2024-03-11T04:00:00.000Z");
        expect(
            createMonthCalendarGrid({
                year: 2024,
                month: 3,
                timeZone: "UTC",
            })?.weeks[0]?.days[0]?.date.toISOString(),
        ).toBe("2024-02-26T00:00:00.000Z");
    });

    it("returns undefined for a month outside 1 through 12 or a non-integer year", () => {
        expect(
            createMonthCalendarGrid({ year: 2024, month: 0 }),
        ).toBeUndefined();
        expect(
            createMonthCalendarGrid({ year: 2024.5, month: 2 }),
        ).toBeUndefined();
        expect(
            createMonthCalendarGrid({ year: Number.NaN, month: 11 }),
        ).toBeUndefined();
        expect(
            createMonthCalendarGrid({ year: 2026, month: 1.5 }),
        ).toBeUndefined();
        expect(
            createMonthCalendarGrid({
                year: 2024,
                month: 2,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            createMonthCalendarGrid({
                year: 275_761,
                month: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            year: 2021,
            month: 2,
            timeZone: "UTC",
        });
        const grid = createMonthCalendarGrid(input);

        expect(grid?.weeks).toHaveLength(4);
        expect(input).toEqual({ year: 2021, month: 2, timeZone: "UTC" });
    });
});
