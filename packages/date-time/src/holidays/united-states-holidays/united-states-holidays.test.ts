import { describe, expect, it } from "vitest";
import { unitedStatesHolidays } from "../united-states.js";

describe("unitedStatesHolidays", () => {
    it("uses the observed Independence Day in 2026", () => {
        expect(unitedStatesHolidays(2026))?.toHaveLength(11);
        expect(
            unitedStatesHolidays(2026)?.find(
                (holiday) => holiday.name === "Independence Day",
            ),
        ).toEqual({ date: "2026-07-03", name: "Independence Day" });
    });

    it("returns undefined when the year is not an integer", () => {
        expect(
            unitedStatesHolidays("2026" as unknown as number),
        ).toBeUndefined();
    });
});

describe("unitedStatesHolidays start years and year edges", () => {
    const names = (year: number): string[] =>
        (unitedStatesHolidays(year) ?? []).map(
            (holiday) => holiday.name as string,
        );

    it("has no Juneteenth before 2021 and no Martin Luther King Jr. Day before 1986", () => {
        expect(names(2020)).not.toContain(
            "Juneteenth National Independence Day",
        );
        expect(unitedStatesHolidays(2021)).toContainEqual({
            date: "2021-06-18",
            name: "Juneteenth National Independence Day",
        });
        expect(names(1985)).not.toContain(
            "Birthday of Martin Luther King, Jr.",
        );
        expect(unitedStatesHolidays(1986)).toContainEqual({
            date: "1986-01-20",
            name: "Birthday of Martin Luther King, Jr.",
        });
    });

    it("lists New Year's Day 2022 under 2022 with its observed day in 2021", () => {
        expect(unitedStatesHolidays(2022)).toContainEqual({
            date: "2021-12-31",
            name: "New Year's Day",
        });
        expect(unitedStatesHolidays(2021)).not.toContainEqual({
            date: "2021-12-31",
            name: "New Year's Day",
        });
    });
});
