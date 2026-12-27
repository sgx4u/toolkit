import { describe, expect, it } from "vitest";
import { remapRange } from "./remap-range.js";

const range = { fromStart: 0, fromEnd: 10, toStart: 0, toEnd: 100 };

describe("remapRange", () => {
    it("keeps the place in the range", () => {
        expect(remapRange({ ...range, value: 5 })).toBe(50);
        expect(remapRange({ ...range, value: 15 })).toBe(150);
        expect(
            remapRange({ ...range, value: 2.5, toStart: 100, toEnd: 0 }),
        ).toBe(75);
    });

    it("stops at the bounds with clamp", () => {
        expect(remapRange({ ...range, value: 15, clamp: true })).toBe(100);
        expect(remapRange({ ...range, value: -5, clamp: true })).toBe(0);
    });

    it("has no answer for an empty source or bad numbers", () => {
        expect(remapRange({ ...range, value: 1, fromEnd: 0 })).toBeUndefined();
        expect(remapRange({ ...range, value: Number.NaN })).toBeUndefined();
    });
});
