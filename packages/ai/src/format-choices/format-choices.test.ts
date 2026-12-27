import { describe, expect, it } from "vitest";
import { formatChoices } from "./format-choices.js";

describe("formatChoices", () => {
    it("labels each choice", () => {
        expect(formatChoices(["Paris", "London", "Rome"])).toBe(
            "A. Paris\nB. London\nC. Rome",
        );
        expect(formatChoices([])).toBe("");
        expect(formatChoices(["a\nb"])).toBe("A. a b");
    });

    it("throws above 26 choices", () => {
        const choices = Array.from({ length: 27 }, () => "x");
        expect(() => formatChoices(choices)).toThrow(
            "formatChoices: choices must be at most 26 items, received 27",
        );
        expect(formatChoices(choices.slice(1))).toContain("Z. x");
    });
});
