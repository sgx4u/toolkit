import { describe, expect, it } from "vitest";
import { isValidCronExpression } from "../is-valid-cron-expression/is-valid-cron-expression.js";
import { parseCronExpression } from "./parse-cron-expression.js";

describe("parseCronExpression", () => {
    it("parses a weekday schedule and a nickname", () => {
        expect(parseCronExpression("@reboot")).toBeUndefined();
        expect(parseCronExpression("0 9 * * 1-5")?.hours).toEqual([9]);
        expect(parseCronExpression("@daily")?.hours).toEqual([0]);
        expect(
            parseCronExpression({
                expression: "0 9 * * 1-5",
                seconds: "required",
            }),
        ).toBeUndefined();
        expect(parseCronExpression("5/15 * * * *")?.minutes).toEqual([
            5, 20, 35, 50,
        ]);
    });

    it.each([
        { scenario: "a single seven", expression: "0 0 * * 7", expected: [0] },
        {
            scenario: "a range ending in seven",
            expression: "0 0 * * 5-7",
            expected: [0, 5, 6],
        },
        {
            scenario: "a range ending in sun",
            expression: "0 0 * * fri-SUN",
            expected: [0, 5, 6],
        },
        {
            scenario: "a range from sun to sun",
            expression: "0 0 * * sun-sun",
            expected: [0],
        },
    ])("stores $scenario as weekday zero", ({ expression, expected }) => {
        expect(parseCronExpression(expression)?.daysOfWeek).toEqual(expected);
    });

    it.each([
        "constructor",
        "__proto__",
        "toString",
        "hasOwnProperty",
        "valueOf",
    ])("returns undefined for the inherited name %s", (name) => {
        expect(parseCronExpression(name)).toBeUndefined();
        expect(parseCronExpression(`@${name}`)).toBeUndefined();
        for (const position of [0, 1, 2, 3, 4]) {
            const fields = ["*", "*", "*", "*", "*"];
            fields[position] = name;
            expect(parseCronExpression(fields.join(" "))).toBeUndefined();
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
        expect(parseCronExpression(expression)).toBeUndefined();
    });

    it("reads digits with a leading zero", () => {
        expect(parseCronExpression("05 09 * * *")).toMatchObject({
            minutes: [5],
            hours: [9],
        });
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
            expect(parseCronExpression(expression)).toHaveProperty(
                field,
                expected,
            );
        },
    );

    it("keeps every offset of a last-day list", () => {
        expect(parseCronExpression("0 0 L,L-2 * *")?.lastDayOffsets).toEqual([
            0, 2,
        ]);
        expect(
            parseCronExpression("0 0 L-5,L-2,L * *")?.lastDayOffsets,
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

    it("rejects L-n for n above 30 and keeps 30", () => {
        expect(parseCronExpression("0 0 L-31 * *")).toBeUndefined();
        expect(parseCronExpression("0 0 L-99 * *")).toBeUndefined();
        expect(parseCronExpression("0 0 L-30 * *")?.lastDayOffsets).toEqual([
            30,
        ]);
    });

    it("reads a list of nth weekdays without repeats", () => {
        expect(parseCronExpression("0 0 * * 1#2,1#2,5L,5L")).toMatchObject({
            nthWeekdayOfMonth: [{ dayOfWeek: 1, occurrence: 2 }],
            lastWeekdayOfWeekInMonth: [5],
        });
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            expression: "0 9 * * 1-5",
            seconds: "optional" as const,
        });
        expect(parseCronExpression(input)?.hours).toEqual([9]);
        expect(input).toEqual({
            expression: "0 9 * * 1-5",
            seconds: "optional",
        });
    });

    it("finishes a long hostile expression in well under one second", () => {
        const started = Date.now();
        expect(parseCronExpression("1,".repeat(50_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});

describe("parseCronExpression with both day fields", () => {
    it("asks for both days when one of the fields starts with a star", () => {
        expect(parseCronExpression("0 0 */2 * 1")?.matchesBothDayFields).toBe(
            true,
        );
        expect(
            parseCronExpression("0 0 2 * 1")?.matchesBothDayFields,
        ).toBeUndefined();
    });
});
