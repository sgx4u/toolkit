import { describe, expect, it } from "vitest";
import { fromMajorUnits } from "./from-major-units/from-major-units.js";
import { isMoney } from "./is-money/is-money.js";
import { parseMoney } from "./parse-money/parse-money.js";

/** Text and data from outside must not hang or give a wrong amount. */
const hostileTexts = [
    "1".repeat(1_000_000),
    `${" ".repeat(1_000_000)}1`,
    "$".repeat(100),
    `1${",000".repeat(24)}`,
    "1e308",
    "Infinity",
    "NaN",
    "\u0000",
    "\uD800",
    "__proto__",
];

describe("hostile input", () => {
    it("is refused by the readers", () => {
        for (const text of hostileTexts) {
            expect(parseMoney({ text, currency: "USD" })).toBeUndefined();
            expect(() =>
                fromMajorUnits({ value: text, currency: "USD" }),
            ).toThrow(RangeError);
        }
    });

    it("is not money", () => {
        const data: unknown = JSON.parse('{"__proto__":{"amount":1}}');

        expect(isMoney(data)).toBe(false);
    });
});
