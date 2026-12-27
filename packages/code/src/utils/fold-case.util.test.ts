import { describe, expect, it } from "vitest";
import { foldCase } from "./fold-case.util.js";

describe("foldCase", () => {
    it("joins the characters a case-insensitive RegExp joins", () => {
        const characters = "aAkKsSzZ0.ßẞſKİıσςΣµμΜǅǄǆθϑ";
        for (const left of characters) {
            for (const right of characters) {
                const expression = new RegExp(
                    `^${left === "." ? "\\." : left}$`,
                    "i",
                );
                expect(foldCase(left) === foldCase(right)).toBe(
                    expression.test(right),
                );
            }
        }
    });
});
