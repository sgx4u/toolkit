import { describe, expect, it } from "vitest";
import {
    isAlphaComponent,
    isPercentage,
    readColorFunction,
    readDecimal,
    stripHueUnit,
} from "./color-function.util.js";

describe("readColorFunction", () => {
    it("reads comma and space forms", () => {
        expect(readColorFunction("rgb(1, 2, 3)", ["rgb", "rgba"])).toEqual({
            channels: ["1", "2", "3"],
            alpha: undefined,
        });
        expect(readColorFunction("rgb(1 2 3 / 0.5)", ["rgb", "rgba"])).toEqual({
            channels: ["1", "2", "3"],
            alpha: "0.5",
        });
        expect(readColorFunction("hsl(1, 2, 3)", ["rgb"])).toBeUndefined();
        expect(readColorFunction("rgb(1\u00a02 3)", ["rgb"])).toBeUndefined();
    });
});

describe("color numbers", () => {
    it("reads decimals, percentages, alpha and hue units", () => {
        expect(readDecimal(".5")).toBe(0.5);
        expect(readDecimal("5.")).toBeUndefined();
        expect(isPercentage("50%")).toBe(true);
        expect(isPercentage("101%")).toBe(false);
        expect(isAlphaComponent("0.5")).toBe(true);
        expect(isAlphaComponent("150%")).toBe(false);
        expect(stripHueUnit("1.5turn")).toBe("1.5");
        expect(stripHueUnit("10grad")).toBe("10");
        expect(stripHueUnit("1turn")).toBe("1");
        expect(stripHueUnit("10deg")).toBe("10");
        expect(stripHueUnit("10rad")).toBe("10");
        expect(stripHueUnit("10")).toBe("10");
        expect(readDecimal("+")).toBeUndefined();
        expect(readDecimal("1a")).toBeUndefined();
        expect(readDecimal("")).toBeUndefined();
        expect(readColorFunction("rgb1(1, 2, 3)", ["rgb"])).toBeUndefined();
        expect(readColorFunction("(1, 2, 3)", ["rgb"])).toBeUndefined();
        expect(readColorFunction("rgb(1, 2, 3", ["rgb"])).toBeUndefined();
    });
});
