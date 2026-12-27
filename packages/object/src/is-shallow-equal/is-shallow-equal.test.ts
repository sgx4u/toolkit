import { describe, expect, it } from "vitest";
import { isShallowEqual } from "./is-shallow-equal.js";

describe("isShallowEqual", () => {
    it.each([
        [{ a: 1 }, { a: 1 }, true],
        [[1, 2], [1, 2], true],
        [1, 1, true],
        [{ a: {} }, { a: {} }, false],
        [{ a: 1 }, { b: 1 }, false],
        [{ a: 1 }, { a: 1, b: 2 }, false],
        [{ a: undefined }, { b: undefined }, false],
        [[1], { 0: 1 }, false],
        [{ 0: 1 }, [1], false],
        [[], null, false],
        [null, [], false],
        [[], { length: 0 }, false],
        [{}, new Date(0), false],
        [new Date(0), new Date(0), false],
    ])("compares %o with %o", (first, second, expected) => {
        expect(isShallowEqual({ first, second })).toBe(expected);
    });

    it("compares the length of arrays with empty slots", () => {
        expect(isShallowEqual({ first: new Array(3), second: [] })).toBe(false);
        expect(
            isShallowEqual({ first: new Array(3), second: new Array(3) }),
        ).toBe(true);
    });
});
