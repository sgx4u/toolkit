import { describe, expect, it } from "vitest";
import { assertOneLength, assertVectorCount } from "./embed.util.js";

describe("embed util", () => {
    it("checks the number and the lengths of vectors", () => {
        expect(() => assertVectorCount("f", [[1]], ["a"])).not.toThrow();
        expect(() => assertVectorCount("f", [], ["a"])).toThrow(
            "f: embed must return one vector for each text, received 0 for 1",
        );
        expect(() => assertOneLength("f", [])).not.toThrow();
        expect(() => assertOneLength("f", [[1], [1, 2]])).toThrow(RangeError);
        expect(() => assertOneLength("f", [[1]], 2)).toThrow(RangeError);
    });
});
