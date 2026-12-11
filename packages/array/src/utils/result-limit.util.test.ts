import { describe, expect, it } from "vitest";
import { assertResultCount, maximumResultCount } from "./result-limit.util.js";

describe("assertResultCount", () => {
    const call = (count: number, itemsPerResult?: number): void => {
        assertResultCount({
            functionName: "example",
            name: "size",
            received: count,
            count,
            results: "groups",
            ...(itemsPerResult === undefined ? {} : { itemsPerResult }),
        });
    };

    it("allows exactly 1,000,000 results and rejects one more", () => {
        expect(maximumResultCount).toBe(1_000_000);
        expect(() => call(1_000_000)).not.toThrow();
        expect(() => call(1_000_001)).toThrow(
            new RangeError(
                'example: expected "size" to be small enough to build at most 1000000 groups, not 1000001, but received 1000001.',
            ),
        );
        expect(() => call(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    });

    it("allows exactly 10,000,000 items across the results and rejects one more", () => {
        expect(() => call(1_000_000, 10)).not.toThrow();
        expect(() => call(1, 10_000_001)).toThrow(
            new RangeError(
                'example: expected "size" to be small enough to build at most 10000000 items in all groups, not 10000001, but received 1.',
            ),
        );
    });

    it("rejects a count or an item total that is NaN", () => {
        expect(() => call(Number.NaN)).toThrow(RangeError);
        expect(() => call(1, Number.NaN)).toThrow(
            new RangeError(
                'example: expected "size" to be small enough to build at most 10000000 items in all groups, not NaN, but received 1.',
            ),
        );
    });
});
