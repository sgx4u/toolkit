import { describe, expect, it } from "vitest";
import { lineNumberAt } from "./line-number.util.js";

describe("lineNumberAt", () => {
    it("counts lines from 1, and a line break belongs to the line it ends", () => {
        expect([0, 1, 2, 3].map((at) => lineNumberAt("a\nb\n", at))).toEqual([
            1, 1, 2, 2,
        ]);
    });
});
