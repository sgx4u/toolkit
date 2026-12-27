import { describe, expect, it } from "vitest";
import { toAsciiLowerCase } from "./ascii-case.util.js";

describe("toAsciiLowerCase", () => {
    it("lower-cases ASCII letters and leaves other characters", () => {
        expect(toAsciiLowerCase("GB82")).toBe("gb82");
        expect(toAsciiLowerCase("\u212aÉ")).toBe("\u212aÉ");
        expect(toAsciiLowerCase("")).toBe("");
    });
});
