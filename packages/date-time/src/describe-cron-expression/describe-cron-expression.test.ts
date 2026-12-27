import { describe, expect, it } from "vitest";
import { parseCronExpression } from "../parse-cron-expression/parse-cron-expression.js";
import { describeCronExpression } from "./describe-cron-expression.js";

describe("describeCronExpression", () => {
    it("describes a weekday office schedule in 12-hour time by default", () => {
        expect(describeCronExpression("0 9 * * 1-5")).toBe(
            "At 09:00 AM, Monday through Friday",
        );
        expect(describeCronExpression({ schedule: "0 9 * * 1-5" })).toBe(
            "At 09:00 AM, Monday through Friday",
        );
        expect(
            describeCronExpression({
                schedule: "0 9 * * 1-5",
                hourCycle: "h12",
            }),
        ).toBe("At 09:00 AM, Monday through Friday");
        const parsed = parseCronExpression("0 9 * * 1-5");
        expect(parsed).toBeDefined();
        if (parsed !== undefined) {
            expect(describeCronExpression(parsed)).toBe(
                "At 09:00 AM, Monday through Friday",
            );
        }
    });

    it("writes the first morning of the year and a Sunday midnight", () => {
        expect(describeCronExpression("0 0 1 1 *")).toBe(
            "At 12:00 AM, on the 1st, in January",
        );
        expect(describeCronExpression("0 0 * * 0")).toBe("At 12:00 AM, Sunday");
    });

    it("uses 24-hour time when hourCycle is h23 and returns undefined for text that does not parse", () => {
        expect(
            describeCronExpression({
                schedule: "0 9 * * 1-5",
                hourCycle: "h23",
            }),
        ).toBe("At 09:00, Monday through Friday");
        expect(describeCronExpression("not a cron")).toBeUndefined();
        expect(describeCronExpression("")).toBeUndefined();
        expect(describeCronExpression("0/15 9-17 * * 1-5")).toBe(
            "Every 15 minutes past hours 09 through 17, Monday through Friday",
        );
        expect(describeCronExpression("*/15 9-17 * * 1-5")).toBe(
            "Every 15 minutes past hours 09 through 17, Monday through Friday",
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
        expect(describeCronExpression(schedule)).toBe(expected);
    });
});

describe("describeCronExpression writes every field", () => {
    it.each([
        { schedule: "30 8 * * *", expected: "At 08:30 AM" },
        { schedule: "30 15 9 * * *", expected: "At 09:15:30 AM" },
        { schedule: "0/30 * * * * *", expected: "Every 30 seconds" },
        { schedule: "30 * * * * *", expected: "At second 30 of every minute" },
        { schedule: "* * * * * *", expected: "Every second" },
        {
            schedule: "*/15 9-17 * * *",
            expected: "Every 15 minutes past hours 09 through 17",
        },
        {
            schedule: "0 9,17 * * *",
            expected: "At minute 00 past hours 09 and 17",
        },
        { schedule: "* 9 * * *", expected: "Every minute past hour 09" },
        { schedule: "0 9 15 * *", expected: "At 09:00 AM, on the 15th" },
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
        expect(describeCronExpression(schedule)).toBe(expected);
    });

    it("never writes two schedules that fire differently the same way", () => {
        const expressions = [
            "0 9 * * 1-5",
            "0 9 * * 1,5",
            "*/15 * * * *",
            "0 9 1 * 1",
            "0 0 29 2 *",
            "0 9 L * *",
            "30 15 9 * * *",
            "* * * * *",
        ];
        const seen = new Map<string, string>();
        for (const text of expressions) {
            const { expression: _ignored, ...fields } = parseCronExpression(
                text,
            ) ?? { expression: "" };
            const key = JSON.stringify(fields);
            const description = describeCronExpression(text);
            expect(description).toBeDefined();
            if (description === undefined) continue;
            expect(seen.get(description) ?? key).toBe(key);
            seen.set(description, key);
        }
    });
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
        expect(describeCronExpression(schedule)).toBe(expected);
    });
});

describe("describeCronExpression steps inside steps", () => {
    it.each([
        {
            schedule: "*/30 */12 * * *",
            expected: "Every 30 minutes past hours 00 and 12",
        },
        {
            schedule: "* */12 * * *",
            expected: "Every minute past hours 00 and 12",
        },
        {
            schedule: "*/30 */20 * * * *",
            expected: "Every 30 seconds of minutes 00, 20 and 40 of every hour",
        },
        { schedule: "5 */6 * * *", expected: "At minute 05 of every 6 hours" },
    ])("writes $schedule without two repeats", ({ schedule, expected }) => {
        expect(describeCronExpression(schedule)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            schedule: "0 9 * * 1-5",
            hourCycle: "h12" as const,
        });
        expect(describeCronExpression(input)).toBe(
            "At 09:00 AM, Monday through Friday",
        );
        expect(input).toEqual({
            schedule: "0 9 * * 1-5",
            hourCycle: "h12",
        });
    });
});

describe("describeCronExpression when a day must match both fields", () => {
    it("says so", () => {
        expect(describeCronExpression("0 0 */10 * 1")).toBe(
            "At 12:00 AM, on the 1st, 11th, 21st and 31st, only when also on Monday",
        );
    });
});
