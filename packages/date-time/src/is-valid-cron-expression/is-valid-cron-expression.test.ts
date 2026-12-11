import { describe, expect, it } from "vitest";
import { isValidCronExpression } from "../cron.js";

describe("isValidCronExpression", () => {
    it("accepts a nickname and a weekday schedule", () => {
        expect(isValidCronExpression({ expression: "@daily" })).toBe(true);
        expect(isValidCronExpression({ expression: "0 9 * * 1-5" })).toBe(true);
    });

    it("rejects @reboot, an empty string, and a 5-field expression when seconds are required", () => {
        expect(isValidCronExpression({ expression: "@reboot" })).toBe(false);
        expect(isValidCronExpression({ expression: "" })).toBe(false);
        expect(isValidCronExpression({ expression: "not a cron" })).toBe(false);
        expect(isValidCronExpression({ expression: "0 0 1W,15W * *" })).toBe(
            false,
        );
        expect(
            isValidCronExpression({
                expression: "0 9 * * 1-5",
                seconds: "required",
            }),
        ).toBe(false);
        expect(
            isValidCronExpression({
                expression: "0 0 9 * * 1-5",
                seconds: "required",
            }),
        ).toBe(true);
        expect(
            isValidCronExpression({
                expression: "0 0 9 * * 1-5",
                seconds: "none",
            }),
        ).toBe(false);
        expect(
            isValidCronExpression({
                expression: "0 9 * * 1-5",
                seconds: "none",
            }),
        ).toBe(true);
    });

    it("returns false for text that is not a schedule and throws for a bad option", () => {
        expect(isValidCronExpression({ expression: "not a cron" })).toBe(false);
        expect(() => isValidCronExpression({ expression: 5 as never })).toThrow(
            TypeError,
        );
        expect(() =>
            isValidCronExpression({
                expression: "0 9 * * *",
                seconds: "always" as never,
            }),
        ).toThrow(RangeError);
    });

    it("treats seconds as optional", () => {
        expect(isValidCronExpression({ expression: "0 9 * * *" })).toBe(
            isValidCronExpression({
                expression: "0 9 * * *",
                seconds: "optional",
            }),
        );
        expect(isValidCronExpression({ expression: "0 0 9 * * *" })).toBe(true);
    });
});

describe("isValidCronExpression malformed fields", () => {
    it.each([
        { scenario: "a nearest weekday of zero", expression: "0 0 0W * *" },
        { scenario: "a nearest weekday past 31", expression: "0 0 32W * *" },
        {
            scenario: "a star mixed with a number in the day of week",
            expression: "0 0 * * *,5",
        },
        { scenario: "a step of zero", expression: "*/0 * * * *" },
        { scenario: "a step that is not a number", expression: "*/x * * * *" },
        { scenario: "a range with three bounds", expression: "1-2-3 * * * *" },
        { scenario: "an empty list item", expression: "5,,6 * * * *" },
        { scenario: "a field that is only a step", expression: "/5 * * * *" },
        {
            scenario: "a field with two step markers",
            expression: "1/2/3 * * * *",
        },
        { scenario: "too few fields", expression: "* * *" },
    ])("rejects $scenario", ({ expression }) => {
        expect(isValidCronExpression({ expression })).toBe(false);
    });

    it("rejects five fields when seconds are required and six when they are not allowed", () => {
        expect(
            isValidCronExpression({
                expression: "0 9 * * *",
                seconds: "required",
            }),
        ).toBe(false);
        expect(
            isValidCronExpression({
                expression: "0 0 9 * * *",
                seconds: "none",
            }),
        ).toBe(false);
    });
});
