import { describe, expect, it } from "vitest";
import { compareCodeUnits } from "./compare-code-units.util.js";

describe("compareCodeUnits", () => {
    it("orders by UTF-16 code unit, so upper case sorts before lower case", () => {
        expect(["b", "a", "B", "a"].sort(compareCodeUnits)).toEqual([
            "B",
            "a",
            "a",
            "b",
        ]);
    });

    it("returns zero for equal strings", () => {
        expect(compareCodeUnits("src/a.ts", "src/a.ts")).toBe(0);
    });
});
