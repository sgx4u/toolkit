import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { describeCronExpression, parseCronExpression } from "../cron.js";

describe("describeCronExpression", () => {
    it("describes a weekday office schedule in 12-hour time by default", () => {
        expect(describeCronExpression({ schedule: "0 9 * * 1-5" })).toBe(
            "At 09:00 AM, Monday through Friday",
        );
        expect(
            describeCronExpression({
                schedule: "0 9 * * 1-5",
                hourCycle: "h12",
            }),
        ).toBe("At 09:00 AM, Monday through Friday");
        const parsed = parseCronExpression({ expression: "0 9 * * 1-5" });
        expect(parsed).toBeDefined();
        if (parsed !== undefined) {
            expect(describeCronExpression({ schedule: parsed })).toBe(
                "At 09:00 AM, Monday through Friday",
            );
        }
    });

    it("writes midnight on leap day and the first morning of the year", () => {
        expect(describeCronExpression({ schedule: "0 0 29 2 *" })).toBe(
            "At 12:00 AM, on the 29th, in February",
        );
        expect(describeCronExpression({ schedule: "0 0 1 1 *" })).toBe(
            "At 12:00 AM, on the 1st, in January",
        );
        expect(describeCronExpression({ schedule: "0 0 * * 0" })).toBe(
            "At 12:00 AM, Sunday",
        );
    });

    it("uses 24-hour time when hourCycle is h23 and returns undefined for text that does not parse", () => {
        expect(
            describeCronExpression({
                schedule: "0 9 * * 1-5",
                hourCycle: "h23",
            }),
        ).toBe("At 09:00, Monday through Friday");
        expect(
            describeCronExpression({ schedule: "not a cron" }),
        ).toBeUndefined();
        expect(describeCronExpression({ schedule: "" })).toBeUndefined();
    });

    it("rejects an unknown hour cycle", () => {
        expect(() =>
            describeCronExpression({
                schedule: "0 9 * * *",
                hourCycle: "h24" as "h12",
            }),
        ).toThrow(RangeError);
        expect(() =>
            describeCronExpression({
                schedule: "0 9 * * *",
                hourCycle: "h24" as "h12",
            }),
        ).toThrow(
            'describeCronExpression: expected "hourCycle" to be "h12" or "h23", but received "h24".',
        );
    });
});

describe("describeCronExpression clocks and weekday lists", () => {
    it.each([
        {
            scenario: "one minute of every hour",
            schedule: "5 * * * *",
            expected: "At minute 05 of every hour",
        },
        {
            scenario: "a list of minutes",
            schedule: "*/15 * * * *",
            expected: "Every 15 minutes",
        },
        {
            scenario: "an afternoon hour",
            schedule: "0 17 * * *",
            expected: "At 05:00 PM",
        },
        {
            scenario: "a weekday list that is not a range",
            schedule: "0 9 * * 1,3,5",
            expected: "At 09:00 AM, Monday, Wednesday and Friday",
        },
        {
            scenario: "two consecutive weekdays",
            schedule: "0 9 * * 1,2",
            expected: "At 09:00 AM, Monday and Tuesday",
        },
    ])("describes $scenario", ({ schedule, expected }) => {
        expect(describeCronExpression({ schedule })).toBe(expected);
    });
});

describe("describeCronExpression writes every field", () => {
    it.each([
        { schedule: "30 8 * * *", expected: "At 08:30 AM" },
        { schedule: "30 15 9 * * *", expected: "At 09:15:30 AM" },
        {
            schedule: "0/30 * * * * *",
            expected: "Every 30 seconds",
        },
        { schedule: "30 * * * * *", expected: "At second 30 of every minute" },
        {
            schedule: "* * * * * *",
            expected: "Every second",
        },
        {
            schedule: "*/15 9-17 * * *",
            expected: "Every 15 minutes past hours 09 through 17",
        },
        {
            schedule: "0 9,17 * * *",
            expected: "At minute 00 past hours 09 and 17",
        },
        { schedule: "* 9 * * *", expected: "Every minute past hour 09" },
        {
            schedule: "0 9 15 * *",
            expected: "At 09:00 AM, on the 15th",
        },
        {
            schedule: "0 9 1,15 * *",
            expected: "At 09:00 AM, on the 1st and 15th",
        },
        {
            schedule: "0 9 */10 * *",
            expected: "At 09:00 AM, on the 1st, 11th, 21st and 31st",
        },
        {
            schedule: "0 9 L * *",
            expected: "At 09:00 AM, on the last day of the month",
        },
        {
            schedule: "0 9 L,L-2 * *",
            expected:
                "At 09:00 AM, on the last day of the month and on the third-to-last day of the month",
        },
        {
            schedule: "0 9 15W * *",
            expected: "At 09:00 AM, on the weekday nearest day 15 of the month",
        },
        {
            schedule: "0 9 LW * *",
            expected: "At 09:00 AM, on the last weekday of the month",
        },
        {
            schedule: "0 9 * * 5L",
            expected: "At 09:00 AM, on the last Friday of the month",
        },
        {
            schedule: "0 9 * * 2#1,5#3",
            expected:
                "At 09:00 AM, on the 1st Tuesday of the month and on the 3rd Friday of the month",
        },
        {
            schedule: "0 9 1 * 1",
            expected: "At 09:00 AM, on the 1st or on Monday",
        },
        {
            schedule: "0 9 * * MON,WED-FRI",
            expected: "At 09:00 AM, Monday and Wednesday through Friday",
        },
        {
            schedule: "0 9 * 1,3 *",
            expected: "At 09:00 AM, in January and March",
        },
        {
            schedule: "0 9 * JUN-AUG *",
            expected: "At 09:00 AM, in June through August",
        },
        {
            schedule: "0 9 * */3 *",
            expected: "At 09:00 AM, in January, April, July and October",
        },
        {
            schedule: "0 0 29 2 *",
            expected: "At 12:00 AM, on the 29th, in February",
        },
    ])("writes $schedule as $expected", ({ schedule, expected }) => {
        expect(describeCronExpression({ schedule })).toBe(expected);
    });

    it("writes the same text for a parsed schedule and for an object that is not a schedule as undefined", () => {
        const parsed = parseCronExpression({ expression: "0 9 L,L-2 * 1" });
        expect(describeCronExpression({ schedule: parsed as never })).toBe(
            describeCronExpression({ schedule: "0 9 L,L-2 * 1" }),
        );
        expect(
            describeCronExpression({ schedule: {} as never }),
        ).toBeUndefined();
        expect(() => describeCronExpression({ schedule: 42 as never })).toThrow(
            'describeCronExpression: expected "schedule" to be a cron expression or a parsed schedule, but received 42.',
        );
    });

    it("never writes two schedules that fire differently the same way", () => {
        const minutes = [
            "*",
            "0",
            "5",
            "*/15",
            "0,30",
            "10-20",
            "5/15",
            "1,2,3",
        ];
        const hours = ["*", "0", "9", "9-17", "*/6", "9,17", "8-10,20", "12"];
        const daysOfMonth = [
            "*",
            "?",
            "1",
            "15",
            "1,15",
            "1-31",
            "L",
            "L-2",
            "L,L-2",
            "15W",
            "LW",
            "1-5",
            "*/10",
        ];
        const months = ["*", "1", "2", "1-3", "JAN,MAR", "*/3", "6-8", "1-12"];
        const daysOfWeek = [
            "*",
            "?",
            "1",
            "1-5",
            "0,6",
            "MON,FRI",
            "5L",
            "2#1",
            "1#2,5#3",
            "7",
            "0-6",
        ];
        const seconds = ["", "0 ", "30 ", "*/20 ", "* ", "5,10 "];
        const expression = fc
            .tuple(
                fc.constantFrom(...seconds),
                fc.constantFrom(...minutes),
                fc.constantFrom(...hours),
                fc.constantFrom(...daysOfMonth),
                fc.constantFrom(...months),
                fc.constantFrom(...daysOfWeek),
            )
            .map(([second, ...fields]) => `${second}${fields.join(" ")}`);
        fc.assert(
            fc.property(
                fc.array(expression, { minLength: 2, maxLength: 60 }),
                fc.constantFrom("h12" as const, "h23" as const),
                (expressions, hourCycle) => {
                    const seen = new Map<string, string>();
                    for (const text of expressions) {
                        const { expression: _ignored, ...fields } =
                            parseCronExpression({ expression: text }) ?? {
                                expression: "",
                            };
                        const key = JSON.stringify(fields);
                        const description = describeCronExpression({
                            schedule: text,
                            hourCycle,
                        });
                        if (description === undefined) return false;

                        if ((seen.get(description) ?? key) !== key) {
                            return false;
                        }
                        seen.set(description, key);
                    }

                    return true;
                },
            ),
            { numRuns: 300, seed: 20_261_212 },
        );
    }, 30_000);
});

describe("describeCronExpression wording", () => {
    it.each([
        { schedule: "* * * * *", expected: "Every minute" },
        { schedule: "*/15 * * * *", expected: "Every 15 minutes" },
        {
            schedule: "*/7 * * * *",
            expected:
                "At minutes 00, 07, 14, 21, 28, 35, 42, 49 and 56 of every hour",
        },
        { schedule: "0 */6 * * *", expected: "At minute 00 of every 6 hours" },
        { schedule: "*/10 * * * * *", expected: "Every 10 seconds" },
        {
            schedule: "0 0 29 2 *",
            expected: "At 12:00 AM, on the 29th, in February",
        },
        {
            schedule: "0 0 L-1 * *",
            expected: "At 12:00 AM, on the second-to-last day of the month",
        },
        {
            schedule: "0 0 * * 1,2",
            expected: "At 12:00 AM, Monday and Tuesday",
        },
        {
            schedule: "0 0 * * 1-3",
            expected: "At 12:00 AM, Monday through Wednesday",
        },
        { schedule: "0 0 * 5,6 *", expected: "At 12:00 AM, in May and June" },
    ])("writes $schedule as $expected", ({ schedule, expected }) => {
        expect(describeCronExpression({ schedule })).toBe(expected);
    });
});
