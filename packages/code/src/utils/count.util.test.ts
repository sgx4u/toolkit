import { describe, expect, it } from "vitest";
import { toCount } from "./count.util.js";

describe("toCount", () => {
    it.each([
        [0, 0],
        [3, 3],
        [2.9, 2],
        [-0.5, 0],
        [-1, 0],
        [Number.NaN, 0],
        [Number.NEGATIVE_INFINITY, 0],
        [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
    ])("reads %d as %d", (value, count) => {
        expect(toCount(value)).toBe(count);
    });
});
