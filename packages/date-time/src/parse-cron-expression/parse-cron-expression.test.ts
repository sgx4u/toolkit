import { describe, expect, it } from "vitest";
import {
    describeCronExpression,
    doesCronMatch,
    getNextCronRuns,
    getPreviousCronRuns,
    isValidCronExpression,
    parseCronExpression,
} from "../cron.js";

describe("cron", () => {
    it("parses a weekday schedule and finds the next and previous run", () => {
        expect(parseCronExpression({ expression: "@reboot" })).toBeUndefined();
        expect(isValidCronExpression({ expression: "@daily" })).toBe(true);
        expect(
            parseCronExpression({ expression: "0 9 * * 1-5" })?.hours,
        ).toEqual([9]);
        expect(
            parseCronExpression({
                expression: "0 9 * * 1-5",
                seconds: "required",
            }),
        ).toBeUndefined();
        expect(
            doesCronMatch({
                schedule: "0 9 * * *",
                date: "2026-11-26T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            doesCronMatch({
                schedule: "0 9 * * 1-5",
                date: "2026-11-26T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            doesCronMatch({
                schedule: "0 9 * * 1-5",
                date: "2026-11-28T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            (getNextCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T08:00:00Z",
                timeZone: "UTC",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            (getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                timeZone: "UTC",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(describeCronExpression({ schedule: "0 9 * * 1-5" })).toBe(
            "At 09:00 AM, Monday through Friday",
        );
        expect(() =>
            getNextCronRuns({ schedule: "* * * * *", count: 0 }),
        ).toThrow(RangeError);
    });
});

describe("parseCronExpression non-string expression", () => {
    it("throws a TypeError when the expression is not a string", () => {
        expect(() => parseCronExpression({ expression: 5 as never })).toThrow(
            TypeError,
        );
    });
});

describe("parseCronExpression Sunday written as seven", () => {
    it.each([
        { scenario: "a single seven", expression: "0 0 * * 7", expected: [0] },
        {
            scenario: "a range ending in seven",
            expression: "0 0 * * 5-7",
            expected: [0, 5, 6],
        },
    ])("stores $scenario as weekday zero", ({ expression, expected }) => {
        expect(parseCronExpression({ expression })?.daysOfWeek).toEqual(
            expected,
        );
    });
});

describe("parseCronExpression names, numbers, and steps", () => {
    it.each([
        "constructor",
        "__proto__",
        "toString",
        "hasOwnProperty",
        "valueOf",
    ])("returns undefined for the inherited name %s", (name) => {
        expect(parseCronExpression({ expression: name })).toBeUndefined();
        expect(parseCronExpression({ expression: `@${name}` })).toBeUndefined();
        for (const position of [0, 1, 2, 3, 4]) {
            const fields = ["*", "*", "*", "*", "*"];
            fields[position] = name;
            expect(
                parseCronExpression({ expression: fields.join(" ") }),
            ).toBeUndefined();
        }
    });

    it.each([
        "0x5 * * * *",
        "1e1 * * * *",
        "+5 * * * *",
        "-5 * * * *",
        "*/1e1 * * * *",
        "*/+5 * * * *",
        "1e0-2 * * * *",
        "0 0x1 * * *",
        "0 0 0x1 * *",
        "0 0 * 0x1 *",
        "0 0 * * 0x1",
        "0 0 * * 1e0",
        "0 0 * * +1",
    ])("rejects %s, which is not plain digits", (expression) => {
        expect(parseCronExpression({ expression })).toBeUndefined();
    });

    it("reads digits with a leading zero", () => {
        expect(
            parseCronExpression({ expression: "05 09 * * *" }),
        ).toMatchObject({ minutes: [5], hours: [9] });
    });

    it.each([
        {
            expression: "5/15 * * * *",
            field: "minutes",
            expected: [5, 20, 35, 50],
        },
        { expression: "0 5/10 * * *", field: "hours", expected: [5, 15] },
        {
            expression: "0 0 1/10 * *",
            field: "daysOfMonth",
            expected: [1, 11, 21, 31],
        },
        { expression: "0 0 * 2/5 *", field: "months", expected: [2, 7, 12] },
        {
            expression: "0 0 * * 1/2",
            field: "daysOfWeek",
            expected: [0, 1, 3, 5],
        },
        {
            expression: "10-20/5 * * * *",
            field: "minutes",
            expected: [10, 15, 20],
        },
        { expression: "*/20 * * * *", field: "minutes", expected: [0, 20, 40] },
        { expression: "30 * * * *", field: "minutes", expected: [30] },
    ])(
        "reads $expression as $expected in $field",
        ({ expression, field, expected }) => {
            expect(parseCronExpression({ expression })).toHaveProperty(
                field,
                expected,
            );
        },
    );

    it("keeps every offset of a last-day list", () => {
        expect(
            parseCronExpression({ expression: "0 0 L,L-2 * *" })
                ?.lastDayOffsets,
        ).toEqual([0, 2]);
        expect(
            parseCronExpression({ expression: "0 0 L-5,L-2,L * *" })
                ?.lastDayOffsets,
        ).toEqual([0, 2, 5]);
    });

    it.each([
        "@yearly",
        "@annually",
        "@monthly",
        "@weekly",
        "@daily",
        "@midnight",
        "@hourly",
    ])("reads %s in every seconds mode", (nickname) => {
        for (const seconds of ["optional", "required", "none"] as const) {
            expect(
                parseCronExpression({ expression: nickname, seconds })?.seconds,
            ).toEqual([0]);
            expect(
                isValidCronExpression({ expression: nickname, seconds }),
            ).toBe(true);
        }
    });

    it("names the calling function in its errors", () => {
        expect(() => parseCronExpression({ expression: 5 as never })).toThrow(
            'parseCronExpression: expected "expression" to be a string, but received 5.',
        );
        expect(() => isValidCronExpression({ expression: 5 as never })).toThrow(
            'isValidCronExpression: expected "expression" to be a string, but received 5.',
        );
        expect(() =>
            isValidCronExpression({
                expression: "* * * * *",
                seconds: "sometimes" as never,
            }),
        ).toThrow(
            'isValidCronExpression: expected "seconds" to be "optional", "required", or "none", but received "sometimes".',
        );
        expect(() =>
            parseCronExpression({
                expression: "* * * * *",
                seconds: "sometimes" as never,
            }),
        ).toThrow(
            'parseCronExpression: expected "seconds" to be "optional", "required", or "none", but received "sometimes".',
        );
    });
});
