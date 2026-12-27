import { describe, expect, it } from "vitest";
import { getCheckCharacter } from "./code.util.js";

describe("getCheckCharacter", () => {
    it("computes the check character", () => {
        expect(getCheckCharacter("7KQ4M9X")).toBe("8");
    });
});
