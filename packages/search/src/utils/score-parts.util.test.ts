import { describe, expect, it } from "vitest";
import { addScoreParts } from "./score-parts.util.js";

describe("addScoreParts", () => {
    it("gives the same score for parts in any order", () => {
        const parts = Object.freeze([0.3, 0.2, 0.1]);

        expect(0.3 + 0.2 + 0.1).not.toBe(0.1 + 0.2 + 0.3);
        expect(addScoreParts(parts)).toBe(addScoreParts([0.1, 0.2, 0.3]));
        expect(addScoreParts([])).toBe(0);
    });
});
