import { describe, expect, it } from "vitest";
import { getChoiceLabel, maxChoices } from "./choice.util.js";

describe("getChoiceLabel", () => {
    it("gives the letters in order", () => {
        expect(getChoiceLabel(0)).toBe("A");
        expect(getChoiceLabel(maxChoices - 1)).toBe("Z");
    });
});
