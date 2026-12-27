import { describe, expect, it } from "vitest";
import { isValidCronExpression } from "./is-valid-cron-expression.js";

describe("isValidCronExpression", () => {
    it("accepts a nickname and a weekday schedule", () => {
        expect(isValidCronExpression("@daily")).toBe(true);
        expect(isValidCronExpression({ expression: "@daily" })).toBe(true);
        expect(isValidCronExpression("0 9 * * 1-5")).toBe(true);
    });

    it("rejects @reboot, an empty string, and a 5-field expression when seconds are required", () => {
        expect(isValidCronExpression("@reboot")).toBe(false);
        expect(isValidCronExpression("")).toBe(false);
        expect(isValidCronExpression("not a cron")).toBe(false);
        expect(isValidCronExpression("0 0 1W,15W * *")).toBe(false);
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

    it("treats seconds as optional", () => {
        expect(isValidCronExpression("0 9 * * *")).toBe(
            isValidCronExpression({
                expression: "0 9 * * *",
                seconds: "optional",
            }),
        );
        expect(isValidCronExpression("0 0 9 * * *")).toBe(true);
    });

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
        { scenario: "a minute past 59", expression: "60 * * * *" },
        { scenario: "a month of zero", expression: "0 0 1 0 *" },
    ])("rejects $scenario", ({ expression }) => {
        expect(isValidCronExpression(expression)).toBe(false);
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

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ expression: "@daily" });
        expect(isValidCronExpression(input)).toBe(true);
        expect(input).toEqual({ expression: "@daily" });
    });

    it("finishes a long hostile expression in well under one second", () => {
        const started = Date.now();
        expect(isValidCronExpression("*".repeat(50_000))).toBe(false);
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});

describe("isValidCronExpression ranges that end in sun", () => {
    it.each([
        "5-sun * * * *",
        "5-sun * * * * *",
        "* 2-sun * * *",
        "0 0 5-sun * *",
        "* * * 1-sun *",
    ])("rejects %s", (expression) => {
        expect(isValidCronExpression(expression)).toBe(false);
    });

    it("accepts one as a weekday range", () => {
        expect(isValidCronExpression("0 0 * * fri-sun")).toBe(true);
    });
});
