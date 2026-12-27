import { describe, expect, it } from "vitest";
import { isEqualConstantTime } from "./is-equal-constant-time.js";

describe("isEqualConstantTime", () => {
    it.each<[string | Uint8Array, string | Uint8Array, boolean]>([
        ["abc", "abc", true],
        ["abc", "abd", false],
        ["abc", "ab", false],
        ["ab", "abc", false],
        ["", "a", false],
        ["aa", "a", false],
        ["\uD800", "\uD801", false],
        ["é", new Uint8Array([0xc3, 0xa9]), true],
        [new Uint8Array([1, 2]), new Uint8Array([1, 2]), true],
        [new Uint8Array([1, 2]), new Uint8Array([1, 3]), false],
    ])("compares %j and %j", (value, expected, result) => {
        expect(isEqualConstantTime({ value, expected })).toBe(result);
    });

    it("never accepts a value that is missing", () => {
        const header = new Headers().get("x-api-key");

        expect(isEqualConstantTime({ value: header, expected: "k" })).toBe(
            false,
        );
        expect(isEqualConstantTime({ value: undefined, expected: "k" })).toBe(
            false,
        );
        for (const value of [3e8, { length: 2e8 }, [107]]) {
            expect(
                isEqualConstantTime({
                    value: value as unknown as string,
                    expected: "k",
                }),
            ).toBe(false);
        }
        for (const [wrong, name] of [
            [undefined, "undefined"],
            [null, "null"],
        ] as const) {
            expect(() =>
                isEqualConstantTime({
                    value: undefined,
                    expected: wrong as unknown as string,
                }),
            ).toThrow(
                new RangeError(
                    `isEqualConstantTime: expected must be text or bytes, received ${name}`,
                ),
            );
        }
    });

    it("refuses an empty secret, whatever the value is", () => {
        for (const expected of ["", new Uint8Array(), new ArrayBuffer(0)]) {
            for (const value of ["", "a", null, undefined]) {
                expect(() => isEqualConstantTime({ value, expected })).toThrow(
                    new RangeError(
                        "isEqualConstantTime: expected must not be empty",
                    ),
                );
            }
        }
    });
});
