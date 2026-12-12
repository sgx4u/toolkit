import { describe, expect, it } from "vitest";
import { isWithinBusinessHours } from "../index.js";

const utc = { timeZone: "UTC" };

describe("isWithinBusinessHours", () => {
    it("includes 09:00 and excludes 17:00 on a business day", () => {
        expect(
            isWithinBusinessHours({ date: "2026-11-26T09:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T12:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T16:59:59Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T17:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T08:59:59Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-28T12:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-29T12:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2024-02-29T12:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2024-02-29T17:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "0000-01-03T12:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "0000-01-01T12:00:00Z", ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "9999-12-31T12:00:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "9999-12-31T17:00:00Z", ...utc }),
        ).toBe(false);
    });

    it("closes a holiday and can treat the whole business day as open", () => {
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T12:00:00Z",
                ...{
                    ...utc,
                    holidays: ["2026-11-26"],
                },
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T03:00:00Z",
                ...{
                    ...utc,
                    businessHours: [],
                },
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-26T17:00:00Z",
                ...{
                    ...utc,
                    businessHours: [],
                },
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-28T12:00:00Z",
                ...{
                    ...utc,
                    businessHours: [],
                },
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-27T12:00:00Z",
                ...utc,
                holidays: ["2026-11-27"],
            }),
        ).toBe(false);
    });

    it("honors a split day and an overnight window", () => {
        const split = {
            ...utc,
            businessHours: [
                { start: "09:00", end: "12:00" },
                { start: "13:00", end: "17:00" },
            ],
        };
        const overnight = {
            ...utc,
            businessHours: [{ start: "22:00", end: "06:00" }],
        };

        expect(
            isWithinBusinessHours({ date: "2026-11-26T09:00:00Z", ...split }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T12:00:00Z", ...split }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T12:30:00Z", ...split }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T13:00:00Z", ...split }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-27T23:00:00Z",
                ...overnight,
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-27T23:59:59.999Z",
                ...overnight,
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2026-11-28T02:00:00Z",
                ...overnight,
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-28T06:00:00Z",
                ...overnight,
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-28T22:00:00Z",
                ...overnight,
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-30T02:00:00Z",
                ...overnight,
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-30T22:00:00Z",
                ...overnight,
            }),
        ).toBe(true);
    });

    it("uses the local clock across a daylight-saving change", () => {
        const newYork = { timeZone: "America/New_York" };
        const santiago = { timeZone: "America/Santiago" };

        expect(
            isWithinBusinessHours({ date: "2024-03-11T13:00:00Z", ...newYork }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2024-03-11T12:00:00Z", ...newYork }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2024-03-11T21:00:00Z", ...newYork }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T14:00:00Z", ...newYork }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T13:59:00Z", ...newYork }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: "2026-11-26T13:59:00Z", ...utc }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2024-09-09T13:00:00Z",
                ...santiago,
            }),
        ).toBe(true);
        expect(
            isWithinBusinessHours({
                date: "2024-09-09T11:00:00Z",
                ...santiago,
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2024-09-08T15:00:00Z",
                ...santiago,
            }),
        ).toBe(false);
    });

    it("throws when the date or the time zone is not usable", () => {
        expect(isWithinBusinessHours({ date: "2024-02-30", ...utc })).toBe(
            false,
        );
        expect(
            isWithinBusinessHours({ date: new Date(Number.NaN), ...utc }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({ date: null as unknown as string, ...utc }),
        ).toBe(false);
        expect(() =>
            isWithinBusinessHours({
                date: "2026-11-26T12:00:00Z",
                ...{
                    timeZone: "Mars/Base",
                },
            }),
        ).toThrow(RangeError);
    });
});

const lunchBreakHours = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "17:00" },
];

describe("isWithinBusinessHours calendar rules", () => {
    it.each([
        {
            scenario: "one second before opening",
            date: "2026-11-26T08:59:59Z",
            expected: false,
        },
        {
            scenario: "exactly at opening",
            date: "2026-11-26T09:00:00Z",
            expected: true,
        },
        {
            scenario: "one second before closing",
            date: "2026-11-26T16:59:59Z",
            expected: true,
        },
        {
            scenario: "exactly at closing",
            date: "2026-11-26T17:00:00Z",
            expected: false,
        },
        {
            scenario: "a Saturday",
            date: "2026-11-28T12:00:00Z",
            expected: false,
        },
    ])("is $expected $scenario", ({ date, expected }) => {
        expect(isWithinBusinessHours({ date, timeZone: "UTC" })).toBe(expected);
    });

    it("is closed during a lunch break and open on either side of it", () => {
        const check = (date: string): boolean | undefined =>
            isWithinBusinessHours({
                date,
                businessHours: lunchBreakHours,
                timeZone: "UTC",
            });

        expect(check("2026-11-26T11:59:59Z")).toBe(true);
        expect(check("2026-11-26T12:30:00Z")).toBe(false);
        expect(check("2026-11-26T13:00:00Z")).toBe(true);
    });

    it("is closed on a holiday, however it is written", () => {
        expect(
            isWithinBusinessHours({
                date: "2026-11-27T12:00:00Z",
                holidays: ["2026-11-27"],
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinBusinessHours({
                date: "2026-11-27T12:00:00Z",
                holidays: [{ date: "2026-11-27", name: "Holiday" }],
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("is open on a custom working day and false for a bad date", () => {
        expect(
            isWithinBusinessHours({
                date: "2026-11-29T12:00:00Z",
                workingDays: [7],
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(isWithinBusinessHours({ date: "nope", timeZone: "UTC" })).toBe(
            false,
        );
    });
});

const sparse: unknown[] = [];
sparse[1] = "2026-12-25";

describe("isWithinBusinessHours junk configuration", () => {
    it.each([
        {
            scenario: "a null range",
            businessHours: [null],
            message:
                'expected "businessHours[0]" to be a range of HH:mm, but received null.',
        },
        {
            scenario: "a range without an end",
            businessHours: [{ start: "09:00" }],
            message:
                'expected "businessHours[0]" to be a range of HH:mm, but received an object.',
        },
    ])("throws a package error for $scenario", ({ businessHours, message }) => {
        expect(() =>
            isWithinBusinessHours({
                date: "2026-11-26T10:00:00Z",
                businessHours: businessHours as never,
                timeZone: "UTC",
            }),
        ).toThrow(`isWithinBusinessHours: ${message}`);
    });

    it("checks every holiday entry, hole included", () => {
        expect(() =>
            isWithinBusinessHours({
                date: "2026-11-26T10:00:00Z",
                holidays: sparse as never,
                timeZone: "UTC",
            }),
        ).toThrow(TypeError);
    });
});

describe("isWithinBusinessHours when a clock change is undone within days", () => {
    const pairs = [
        ["America/Recife", "2000-10-08T03:00:00Z", "2000-10-15T02:00:00Z"],
        ["America/Noronha", "2000-10-08T02:00:00Z", "2000-10-15T01:00:00Z"],
        ["America/Boa_Vista", "2000-10-08T04:00:00Z", "2000-10-15T03:00:00Z"],
        ["Asia/Gaza", "2040-10-20T00:00:00Z", "2040-10-26T23:00:00Z"],
        ["Africa/Tunis", "1943-04-17T00:00:00Z", "1943-04-25T01:00:00Z"],
        ["Europe/Vienna", "1945-04-02T01:00:00Z", "1945-04-12T01:00:00Z"],
        ["Europe/Tirane", "1943-03-29T01:00:00Z", "1943-04-10T01:00:00Z"],
    ] as const;

    it("matches the clock of the zone across each pair of changes", () => {
        for (const [timeZone, from, to] of pairs) {
            const clock = new Intl.DateTimeFormat("en-GB", {
                timeZone,
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23",
            });
            const stop = Date.parse(to) + 86_400_000;
            for (
                let at = Date.parse(from) - 86_400_000;
                at < stop;
                at += 1_800_000
            ) {
                const [hour, minute] = clock.format(at).split(":").map(Number);
                const expected =
                    (hour as number) === 10 && (minute as number) < 30;

                expect(
                    isWithinBusinessHours({
                        date: new Date(at),
                        timeZone,
                        workingDays: [1, 2, 3, 4, 5, 6, 7],
                        businessHours: [{ start: "10:00", end: "10:30" }],
                    }),
                ).toBe(expected);
            }
        }
    });

    it("is open at 09:30 local time in Recife on 2000-10-10", () => {
        expect(
            isWithinBusinessHours({
                date: "2000-10-10T11:30:00Z",
                timeZone: "America/Recife",
            }),
        ).toBe(true);
    });
});
