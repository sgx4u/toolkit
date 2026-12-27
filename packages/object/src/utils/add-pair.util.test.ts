import { describe, expect, it } from "vitest";
import { addPair } from "./add-pair.util.js";

describe("addPair", () => {
    it("says whether the pair is unknown", () => {
        const pairs = new Map<object, Set<object>>();
        const [first, second, third] = [{}, {}, {}];

        expect(addPair(pairs, first, second)).toBe(true);
        expect(addPair(pairs, first, second)).toBe(false);
        expect(addPair(pairs, first, third)).toBe(true);
        expect(addPair(pairs, first, third)).toBe(false);
        expect(addPair(pairs, first, second)).toBe(false);
        expect(addPair(pairs, second, first)).toBe(true);
    });
});
