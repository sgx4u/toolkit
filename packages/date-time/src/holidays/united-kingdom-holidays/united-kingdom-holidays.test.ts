import { describe, expect, it } from "vitest";
import { unitedKingdomHolidays } from "../united-kingdom.js";

describe("unitedKingdomHolidays", () => {
    it("returns a named Christmas date", () => {
        expect(
            unitedKingdomHolidays(2026)?.some(
                (holiday) =>
                    holiday.name === "Christmas Day" &&
                    holiday.date === "2026-12-25",
            ),
        ).toBe(true);
    });

    it("returns undefined when the year is not an integer", () => {
        expect(unitedKingdomHolidays(Number.NaN)).toBeUndefined();
    });
});

describe("unitedKingdomHolidays one-off changes and start years", () => {
    const names = (year: number): Record<string, string> =>
        Object.fromEntries(
            (unitedKingdomHolidays(year) ?? []).map((holiday) => [
                holiday.date as string,
                holiday.name as string,
            ]),
        );

    it("moves the Spring and Early May holidays in the years they moved", () => {
        expect(names(2012)).toMatchObject({
            "2012-06-04": "Spring bank holiday",
            "2012-06-05": "Diamond Jubilee bank holiday",
        });
        expect(Object.values(names(2012))).not.toContain("2012-05-28");
        expect(names(2020)).toMatchObject({
            "2020-05-08": "Early May bank holiday",
        });
        expect(names(2020)).not.toHaveProperty("2020-05-04");
        expect(names(2022)).toMatchObject({
            "2022-06-02": "Spring bank holiday",
            "2022-06-03": "Platinum Jubilee bank holiday",
            "2022-09-19": "State Funeral of Queen Elizabeth II",
        });
        expect(names(2022)).not.toHaveProperty("2022-05-30");
        expect(names(2023)).toMatchObject({
            "2023-05-01": "Early May bank holiday",
            "2023-05-08": "Coronation bank holiday",
            "2023-05-29": "Spring bank holiday",
        });
        expect(names(2021)).toMatchObject({
            "2021-05-03": "Early May bank holiday",
            "2021-05-31": "Spring bank holiday",
        });
    });

    it("has no Early May bank holiday before 1978", () => {
        expect(Object.values(names(1977))).not.toContain(
            "Early May bank holiday",
        );
        expect(names(1978)).toMatchObject({
            "1978-05-01": "Early May bank holiday",
        });
    });

    it("keeps each holiday's own name when Christmas falls on a weekend", () => {
        // 2022: Sunday Christmas, Monday Boxing Day. Substitute Christmas is Tuesday.
        expect(names(2022)).toMatchObject({
            "2022-12-26": "Boxing Day",
            "2022-12-27": "Christmas Day",
        });
        // 2021: Saturday Christmas, Sunday Boxing Day.
        expect(names(2021)).toMatchObject({
            "2021-12-27": "Christmas Day",
            "2021-12-28": "Boxing Day",
        });
    });
});

describe("unitedKingdomHolidays one-off days of 1981 to 2011", () => {
    const dates = (year: number): Record<string, string> =>
        Object.fromEntries(
            (unitedKingdomHolidays(year) ?? []).map((holiday) => [
                holiday.date as string,
                holiday.name as string,
            ]),
        );

    it("moves the Early May holiday of 1995 to VE Day", () => {
        expect(dates(1995)).toMatchObject({
            "1995-05-08": "Early May bank holiday",
        });
        expect(dates(1995)).not.toHaveProperty("1995-05-01");
        expect(dates(1996)).toMatchObject({
            "1996-05-06": "Early May bank holiday",
        });
    });

    it("moves the Spring bank holiday of 2002 and adds the Golden Jubilee", () => {
        expect(dates(2002)).toMatchObject({
            "2002-06-03": "Golden Jubilee bank holiday",
            "2002-06-04": "Spring bank holiday",
        });
        expect(dates(2002)).not.toHaveProperty("2002-05-27");
        expect(dates(2003)).toMatchObject({
            "2003-05-26": "Spring bank holiday",
        });
    });

    it("adds the royal weddings and the Millennium", () => {
        expect(dates(1981)).toMatchObject({
            "1981-07-29": "Royal wedding bank holiday",
        });
        expect(dates(1999)).toMatchObject({
            "1999-12-31": "Millennium bank holiday",
        });
        expect(dates(2011)).toMatchObject({
            "2011-04-29": "Royal wedding bank holiday",
        });
    });
});
