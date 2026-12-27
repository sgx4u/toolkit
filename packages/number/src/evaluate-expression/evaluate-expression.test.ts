import { describe, expect, it } from "vitest";
import { evaluateExpression } from "./evaluate-expression.js";

describe("evaluateExpression", () => {
    it.each([
        ["(2 + 3) * 4", 20],
        ["2 + 3 * 4", 14],
        ["10 - 2 - 3", 5],
        ["100 / 10 / 2", 5],
        ["0.1 + 0.2", 0.3],
        ["1200*1.18", 1416],
        ["19.99 * 3", 59.97],
        ["7 % 3", 1],
        ["-7 % 3", -1],
        ["5.5 % 0.2", 0.1],
        ["2 ^ 3 ^ 2", 512],
        ["1.1 ^ 2", 1.21],
        ["2 ^ -2", 0.25],
        ["-2 ^ 2", -4],
        ["(-2) ^ 2", 4],
        ["16 ^ 0.5", 4],
        ["2 ^ 1000", 2 ** 1000],
        ["10 ^ -400", 0],
        ["- - +3", 3],
        ["-0", 0],
        [" .5 + 1. + 1e3 ", 1001.5],
        ["min(3, 1, 2)", 1],
        ["max(3, 1, 2) * 2", 6],
        ["round(2.5)", 3],
        ["round(1.005, 2)", 1.01],
        ["abs(-4) + sqrt(9)", 7],
    ])("reads %j", (expression, value) => {
        expect(evaluateExpression(expression)).toBe(value);
    });

    it.each([
        "",
        " ",
        "1 +",
        "(1",
        "1)",
        "1 2",
        "2(3)",
        "2x",
        "*2",
        "1,5",
        "()",
        "min()",
        "min(1,)",
        "min(1",
        "min(1, price)",
        "2 * )",
        "2 * *",
        "abs(1, 2)",
        "round(1, 2, 3)",
        "round(1, 0.5)",
        "sqrt(-1)",
        "pow(2, 3)",
        "1 / 0",
        "1 % 0",
        "0 ^ -1",
        "(-8) ^ 0.5",
        "9 ^ 9 ^ 9",
        "1e999",
        "1e308 * 10",
        "price",
        "constructor",
        "constructor(1)",
        "process.exit()",
        "a = 1",
        "1; 2",
        "$1",
    ])("refuses %j", (expression) => {
        expect(evaluateExpression(expression)).toBeUndefined();
    });

    it("reads own variables only", () => {
        const variables = Object.freeze({ price: 1200, tax_1: 0.18, min: 2 });
        expect(
            evaluateExpression({
                expression: "price * (1 + tax_1) + min",
                variables,
            }),
        ).toBe(1418);
        expect(
            evaluateExpression({ expression: "toString", variables }),
        ).toBeUndefined();
        expect(
            evaluateExpression({ expression: "Price", variables }),
        ).toBeUndefined();
        expect(
            evaluateExpression({
                expression: "x",
                variables: { x: Number.NaN },
            }),
        ).toBeUndefined();
    });

    it("bounds nesting and length", () => {
        const nested = (depth: number): string =>
            `${"(".repeat(depth)}1${")".repeat(depth)}`;
        expect(evaluateExpression(nested(100))).toBe(1);
        expect(evaluateExpression(nested(101))).toBeUndefined();
        expect(evaluateExpression(`${"-".repeat(500)}1`)).toBeUndefined();
        expect(evaluateExpression(`1${"+1".repeat(499)}`)).toBe(500);
        expect(evaluateExpression(` 1${"+1".repeat(499)}`)).toBe(500);
        expect(evaluateExpression(`1${"+1".repeat(500)}`)).toBeUndefined();
    });

    it.each(["(1 2", "(2 + 3 4", "abs(1 2", "min(1, 2 3"])(
        "refuses %j, where something else stands for the closing bracket",
        (expression) => {
            expect(evaluateExpression(expression)).toBeUndefined();
        },
    );

    it("rounds a negative power once, from the exact quotient", () => {
        expect(evaluateExpression("1.01 ^ -11")).toBe(0.8963237175178053);
        expect(evaluateExpression("1.01 ^ -100")).toBe(0.36971121232911924);
        expect(evaluateExpression("(-2) ^ -3")).toBe(-0.125);
        expect(evaluateExpression("100000 ^ -100")).toBe(0);
    });

    it("does not read an inherited variable", () => {
        const variables = Object.create({ price: 5 }) as Record<string, number>;
        expect(
            evaluateExpression({ expression: "price", variables }),
        ).toBeUndefined();
    });
});
