import { describe, expect, it } from "vitest";
import { createCombinatorics } from "./create-combinatorics.js";

describe("createCombinatorics", () => {
    it("returns the combinatorics helpers and ignores unused config", () => {
        const combinatorics = createCombinatorics({ locale: "en-US" });
        expect(Object.isFrozen(combinatorics)).toBe(true);
        expect(combinatorics.getPairs([1, 2, 3])).toEqual([
            [1, 2],
            [1, 3],
            [2, 3],
        ]);
    });

    it("passes a bare list of arrays to getCartesianProduct", () => {
        const combinatorics = createCombinatorics();
        expect(combinatorics.getCartesianProduct([[1, 2], ["a"]])).toEqual([
            [1, "a"],
            [2, "a"],
        ]);
    });

    it("throws when the config is invalid", () => {
        expect(() => createCombinatorics({ concurrency: 0 })).toThrow(
            new RangeError(
                'createCombinatorics: expected "config.concurrency" to be a positive finite integer or Infinity, but received 0.',
            ),
        );
        expect(() =>
            createCombinatorics({ sensitivity: "loose" as unknown as "base" }),
        ).toThrow(
            new RangeError(
                'createCombinatorics: expected "config.sensitivity" to be "base", "accent", "case", or "variant", but received "loose".',
            ),
        );
    });
});
