import { describe, expect, it } from "vitest";
import { findNumberProblem, listChoices } from "./command-definition.util.js";

describe("findNumberProblem", () => {
    it("allows a number inside its limits", () => {
        expect(
            findNumberProblem({ minimum: 1, maximum: 3 }, 3),
        ).toBeUndefined();
    });

    it("says what an unsafe whole number must be", () => {
        expect(findNumberProblem({ integer: true, minimum: 1 }, 2 ** 53)).toBe(
            `a whole number from 1 to ${Number.MAX_SAFE_INTEGER}`,
        );
    });
});

describe("listChoices", () => {
    it("quotes each choice", () => {
        expect(listChoices(["a", "b"])).toBe('"a", "b"');
    });
});
