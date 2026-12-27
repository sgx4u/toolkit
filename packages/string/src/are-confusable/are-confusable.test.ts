import { describe, expect, it } from "vitest";
import { areConfusable } from "./are-confusable.js";

describe("areConfusable", () => {
    it.each([
        ["paypal", "p\u0430ypal", true],
        ["paypal", "paypa1", true],
        ["paypal", "pay\u200Bpal", true],
        ["paypal", "paypal", true],
        ["paypal", "PayPal", false],
        ["cat", "dog", false],
        ["", "", true],
        ["\uD800", "a", false],
    ])("compares %j and %j", (first, second, expected) => {
        expect(areConfusable(Object.freeze({ first, second }))).toBe(expected);
    });
});
