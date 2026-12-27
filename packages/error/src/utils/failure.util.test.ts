import { describe, expect, it } from "vitest";
import { toFailure } from "./failure.util.js";

describe("toFailure", () => {
    it("holds a listed error and throws the rest", () => {
        expect(toFailure(new SyntaxError("x"), [SyntaxError]).ok).toBe(false);
        expect(() => toFailure("x", [Error])).toThrow("x");
    });
});
