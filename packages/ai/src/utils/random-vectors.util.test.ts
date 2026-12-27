import { describe, expect, it } from "vitest";
import { randomVectors } from "./random-vectors.util.js";

describe("randomVectors", () => {
    it("repeats for a seed", () => {
        expect(randomVectors(1, 2, 3)).toEqual(randomVectors(1, 2, 3));
        expect(randomVectors(1, 2, 3)).not.toEqual(randomVectors(2, 2, 3));
    });
});
