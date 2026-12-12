import { describe, expect, it } from "vitest";
import * as dateTime from "../index.js";

const badDate = "2026-02-30";
const goodDate = "2026-02-10T00:00:00Z";
const maximumDate = new Date(8_640_000_000_000_000);
const minimumDate = new Date(-8_640_000_000_000_000);

/** Each function with a `timeZone` option, called with the rest of its arguments. */
const zonedCalls: Record<
    string,
    (options: { date: string; timeZone: string }) => unknown
> = {
    addDuration: (options) =>
        dateTime.addDuration({ ...options, duration: { days: 1 } }),
    subtractDuration: (options) =>
        dateTime.subtractDuration({ ...options, duration: { days: 1 } }),
    startOfUnit: (options) => dateTime.startOfUnit({ ...options, unit: "day" }),
    endOfUnit: (options) => dateTime.endOfUnit({ ...options, unit: "day" }),
    roundToUnit: (options) => dateTime.roundToUnit({ ...options, unit: "day" }),
    setDateParts: (options) =>
        dateTime.setDateParts({ ...options, parts: { day: 1 } }),
    differenceInUnit: ({ date, timeZone }) =>
        dateTime.differenceInUnit({
            later: date,
            earlier: goodDate,
            unit: "day",
            timeZone,
        }),
    differenceInCalendarUnit: ({ date, timeZone }) =>
        dateTime.differenceInCalendarUnit({
            later: date,
            earlier: goodDate,
            unit: "day",
            timeZone,
        }),
    differenceAsDuration: ({ date, timeZone }) =>
        dateTime.differenceAsDuration({
            later: date,
            earlier: goodDate,
            timeZone,
        }),
    getAge: ({ date, timeZone }) =>
        dateTime.getAge({ birthDate: date, timeZone }),
    getAgeAsDuration: ({ date, timeZone }) =>
        dateTime.getAgeAsDuration({ birthDate: date, timeZone }),
    getNextAnniversary: (options) => dateTime.getNextAnniversary(options),
    getNextWeekday: (options) =>
        dateTime.getNextWeekday({ ...options, weekday: 1 }),
    getPreviousWeekday: (options) =>
        dateTime.getPreviousWeekday({ ...options, weekday: 1 }),
    getUTCOffset: (options) => dateTime.getUTCOffset(options),
    toExcelSerialDate: (options) => dateTime.toExcelSerialDate(options),
    getNextTimeZoneTransition: (options) =>
        dateTime.getNextTimeZoneTransition(options),
    getPreviousTimeZoneTransition: (options) =>
        dateTime.getPreviousTimeZoneTransition(options),
    getTimeZoneTransitions: ({ date, timeZone }) =>
        dateTime.getTimeZoneTransitions({
            interval: { start: date, end: goodDate } as never,
            timeZone,
        }),
    listDatesInInterval: ({ date, timeZone }) =>
        dateTime.listDatesInInterval({ start: date, end: goodDate, timeZone }),
    removeDuplicateDates: ({ date, timeZone }) =>
        dateTime.removeDuplicateDates({ dates: [date], timeZone }),
    sortDates: ({ date, timeZone }) =>
        dateTime.sortDates({ dates: [date], timeZone }),
    clampDate: ({ date, timeZone }) =>
        dateTime.clampDate({
            date,
            start: goodDate,
            end: goodDate,
            timeZone,
        }),
    compareDates: ({ date, timeZone }) =>
        dateTime.compareDates({ first: date, second: goodDate, timeZone }),
    getEarliestDate: ({ date, timeZone }) =>
        dateTime.getEarliestDate({ dates: [date], timeZone }),
    getLatestDate: ({ date, timeZone }) =>
        dateTime.getLatestDate({ dates: [date], timeZone }),
    findClosestDate: ({ date, timeZone }) =>
        dateTime.findClosestDate({ target: date, candidates: [], timeZone }),
    findClosestDateIndex: ({ date, timeZone }) =>
        dateTime.findClosestDateIndex({
            target: date,
            candidates: [],
            timeZone,
        }),
};

describe("bad data and bad options", () => {
    it.each(Object.entries(zonedCalls))(
        "%s returns undefined for a date that does not exist",
        (_name, call) => {
            expect(call({ date: badDate, timeZone: "UTC" })).toBeUndefined();
        },
    );

    it.each(Object.entries(zonedCalls))(
        "%s names itself when the time zone is unknown, even with a bad date",
        (name, call) => {
            for (const date of [badDate, goodDate]) {
                expect(() => call({ date, timeZone: "Mars/Base" })).toThrow(
                    new RegExp(`^${name}: .*timeZone`),
                );
            }
        },
    );

    it("reports a bad option before it reads a bad date", () => {
        const date = badDate;
        const bad = "nope" as never;
        for (const call of [
            () => dateTime.startOfUnit({ date, unit: bad }),
            () =>
                dateTime.startOfUnit({
                    date,
                    unit: "week",
                    weekStartsOn: 8 as 1,
                }),
            () => dateTime.endOfUnit({ date, unit: bad }),
            () => dateTime.roundToUnit({ date, unit: bad }),
            () => dateTime.roundToUnit({ date, unit: "minute", increment: 7 }),
            () =>
                dateTime.roundToUnit({
                    date,
                    unit: "week",
                    weekStartsOn: 8 as 1,
                }),
            () =>
                dateTime.differenceInUnit({
                    later: date,
                    earlier: date,
                    unit: bad,
                }),
            () =>
                dateTime.addDuration({
                    date,
                    duration: { days: 1 },
                    disambiguation: bad,
                }),
            () =>
                dateTime.setDateParts({
                    date,
                    parts: {},
                    disambiguation: bad,
                }),
            () =>
                dateTime.getAge({
                    birthDate: date,
                    leapDayBirthdayInCommonYears: bad,
                }),
            () => dateTime.removeDuplicateDates({ dates: [date], unit: bad }),
            () =>
                dateTime.createDate({
                    year: 2026,
                    month: 13,
                    disambiguation: bad,
                }),
            () =>
                dateTime.getNextAnniversary({
                    date,
                    leapDayBirthdayInCommonYears: bad,
                }),
            () =>
                dateTime.listDatesInInterval({
                    start: date,
                    end: date,
                    alignToUnit: bad,
                }),
            () =>
                dateTime.fromExcelSerialDate({
                    serial: Number.NaN,
                    dateSystem: bad,
                }),
            () =>
                dateTime.getWallTimeStatus({
                    parts: { year: 2026, month: 13 },
                    timeZone: bad,
                }),
        ]) {
            expect(call).toThrow(RangeError);
        }
    });

    it("names the argument that is wrong", () => {
        const dates = { later: goodDate, earlier: goodDate };
        const bad = "nope" as never;
        expect(() =>
            dateTime.differenceAsDuration({ ...dates, largestUnit: bad }),
        ).toThrow('"largestUnit"');
        expect(() =>
            dateTime.differenceAsDuration({ ...dates, smallestUnit: bad }),
        ).toThrow('"smallestUnit"');
        expect(() =>
            dateTime.fromExcelSerialDate({ serial: 1, dateSystem: 1 as 1900 }),
        ).toThrow(/^fromExcelSerialDate: .*"dateSystem"/);
        expect(() =>
            dateTime.getPreviousWeekday({ date: goodDate, weekday: 8 as 1 }),
        ).toThrow(/^getPreviousWeekday: /);
    });
});

describe("results outside the range of Date", () => {
    const timeZone = "UTC";

    it.each([
        {
            name: "addDuration",
            run: () =>
                dateTime.addDuration({
                    date: maximumDate,
                    duration: { days: 1 },
                    timeZone,
                }),
        },
        {
            name: "subtractDuration",
            run: () =>
                dateTime.subtractDuration({
                    date: minimumDate,
                    duration: { months: 1 },
                    timeZone,
                }),
        },
        {
            name: "startOfUnit",
            run: () =>
                dateTime.startOfUnit({
                    date: minimumDate,
                    unit: "year",
                    timeZone,
                }),
        },
        {
            name: "endOfUnit",
            run: () =>
                dateTime.endOfUnit({
                    date: maximumDate,
                    unit: "day",
                    timeZone,
                }),
        },
        {
            name: "roundToUnit",
            run: () =>
                dateTime.roundToUnit({
                    date: maximumDate,
                    unit: "year",
                    mode: "up",
                    timeZone,
                }),
        },
        {
            name: "createDate",
            run: () => dateTime.createDate({ year: 275_761, timeZone }),
        },
        {
            name: "setDateParts",
            run: () =>
                dateTime.setDateParts({
                    date: goodDate,
                    parts: { year: 300_000 },
                    timeZone,
                }),
        },
        {
            name: "getFiscalYearInterval",
            run: () =>
                dateTime.getFiscalYearInterval({
                    fiscalYear: 300_000,
                    fiscalYearStartMonth: 4,
                    timeZone,
                }),
        },
        {
            name: "createMonthCalendarGrid",
            run: () =>
                dateTime.createMonthCalendarGrid({
                    year: 300_000,
                    month: 1,
                    timeZone,
                }),
        },
        {
            name: "fromExcelSerialDate",
            run: () => dateTime.fromExcelSerialDate({ serial: 1e12, timeZone }),
        },
        { name: "fromUnixSeconds", run: () => dateTime.fromUnixSeconds(1e13) },
        { name: "fromJulianDate", run: () => dateTime.fromJulianDate(1e12) },
        {
            name: "fromTemporal",
            run: () => dateTime.fromTemporal({ epochMilliseconds: 1e16 }),
        },
    ])("$name returns undefined, not an Invalid Date", ({ run }) => {
        expect(run()).toBeUndefined();
    });

    it("reads the first and the last instant in every kind of zone", () => {
        for (const zone of ["UTC", "Asia/Kolkata", "America/New_York"]) {
            for (const date of [minimumDate, maximumDate]) {
                expect(
                    dateTime
                        .addDuration({
                            date,
                            duration: { hours: date === maximumDate ? -1 : 1 },
                            timeZone: zone,
                        })
                        ?.getTime(),
                ).toBe(
                    date.getTime() +
                        (date === maximumDate ? -3_600_000 : 3_600_000),
                );
            }
        }
    });
});
