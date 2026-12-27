import { describe, expect, it } from "vitest";
import { toCount } from "./count.util.js";

describe("toCount", () => {
    it.each([
        [2.9, 2],
        [0.5, 0],
        [0, 0],
        [-1, 0],
        [Number.NaN, 0],
        [Infinity, Infinity],
    ])("reads %s as %s", (value, count) => {
        expect(toCount(value)).toBe(count);
    });
});
