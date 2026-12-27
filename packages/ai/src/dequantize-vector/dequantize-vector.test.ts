import { describe, expect, it } from "vitest";
import { dequantizeVector } from "./dequantize-vector.js";

describe("dequantizeVector", () => {
    it("multiplies by the scale", () => {
        expect(dequantizeVector({ values: [64, -127, 0], scale: 0.5 })).toEqual(
            [32, -63.5, 0],
        );
    });

    it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws for a scale of %s",
        (scale) => {
            expect(() => dequantizeVector({ values: [1], scale })).toThrow(
                RangeError,
            );
        },
    );
});
