import { describe, expect, it } from "vitest";
import { toAsciiLowerCase, toAsciiUpperCase } from "./ascii-case.util.js";

describe("toAsciiUpperCase", () => {
    it("upper-cases ASCII letters and leaves other characters", () => {
        expect(toAsciiUpperCase("gb82")).toBe("GB82");
        expect(toAsciiUpperCase("ſk")).toBe("ſK");
        expect(toAsciiUpperCase("")).toBe("");
    });
});

describe("toAsciiLowerCase", () => {
    it("lower-cases ASCII letters and leaves other characters", () => {
        expect(toAsciiLowerCase("GB82")).toBe("gb82");
        expect(toAsciiLowerCase("\u212aÉ")).toBe("\u212aÉ");
        expect(toAsciiLowerCase("")).toBe("");
    });
});
