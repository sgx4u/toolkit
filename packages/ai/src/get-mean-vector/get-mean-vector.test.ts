import { describe, expect, it } from "vitest";
import { getMeanVector } from "./get-mean-vector.js";

describe("getMeanVector", () => {
    it("averages position by position", () => {
        expect(
            getMeanVector({
                vectors: [
                    [1, 0],
                    [0, 1],
                ],
            }),
        ).toEqual([0.5, 0.5]);
    });

    it("weighs vectors", () => {
        expect(
            getMeanVector({
                vectors: [
                    [1, 0],
                    [0, 1],
                ],
                weights: [3, 1],
            }),
        ).toEqual([0.75, 0.25]);
    });

    it("has no answer for no vectors", () => {
        expect(getMeanVector({ vectors: [] })).toBeUndefined();
    });

    it.each([[[1]], [[1, -1]], [[0, 0]], [[1, Number.POSITIVE_INFINITY]]])(
        "throws for weights %o",
        (weights) => {
            expect(() =>
                getMeanVector({ vectors: [[1], [2]], weights }),
            ).toThrow(RangeError);
        },
    );

    it("throws for different lengths", () => {
        expect(() => getMeanVector({ vectors: [[1], [1, 2]] })).toThrow(
            new RangeError(
                "getMeanVector: vectors must have the same length, received 1 and 2",
            ),
        );
    });
});
