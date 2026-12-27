import { describe, expect, it } from "vitest";
import { isEmptyObject } from "./is-empty-object.js";

describe("isEmptyObject", () => {
    it.each([
        [{}, true],
        [{ a: undefined }, false],
        [[], false],
        [null, false],
        [new Map(), false],
    ])("reads %o", (value, expected) => {
        expect(isEmptyObject(value)).toBe(expected);
    });
});
