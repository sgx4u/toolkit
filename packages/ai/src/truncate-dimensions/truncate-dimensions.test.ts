import { describe, expect, it } from "vitest";
import { truncateDimensions } from "./truncate-dimensions.js";

describe("truncateDimensions", () => {
    it("keeps the first numbers at length 1", () => {
        expect(
            truncateDimensions({ vector: [3, 4, 12], dimensions: 2 }),
        ).toEqual([0.6, 0.8]);
        expect(
            truncateDimensions({
                vector: new Float32Array([0, 0, 1]),
                dimensions: 2,
            }),
        ).toEqual([0, 0]);
    });

    it.each([0, -1, 1.5, 4, Number.NaN])("throws for %s", (dimensions) => {
        expect(() =>
            truncateDimensions({ vector: [1, 2, 3], dimensions }),
        ).toThrow(RangeError);
    });
});
