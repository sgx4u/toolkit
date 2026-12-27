import { describe, expect, it } from "vitest";
import { toBinaryVector } from "./to-binary-vector.js";

describe("toBinaryVector", () => {
    it("writes a bit for each number, highest first", () => {
        expect(toBinaryVector([1, -1, 1, 1, -1, -1, -1, 1, 1])).toEqual(
            Uint8Array.of(177, 128),
        );
        expect(toBinaryVector([0, 0])).toEqual(Uint8Array.of(0));
        expect(toBinaryVector([])).toEqual(new Uint8Array());
    });

    it("throws for a number that is not finite", () => {
        expect(() => toBinaryVector([Number.NaN])).toThrow(RangeError);
    });
});
