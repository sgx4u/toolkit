import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { convertColor } from "../convert-color/convert-color.js";
import { isInGamut } from "../is-in-gamut/is-in-gamut.js";
import { parseColor } from "../parse-color/parse-color.js";
import { clampToGamut } from "./clamp-to-gamut.js";

describe("clampToGamut", () => {
    it("leaves an sRGB color as it is", () => {
        expect(clampToGamut("rgb(51 102 153 / 50%)")).toEqual({
            red: 51,
            green: 102,
            blue: 153,
            alpha: 0.5,
        });
    });

    it("lowers chroma and keeps lightness and hue close", () => {
        const result = clampToGamut("oklch(0.9 0.4 260)")!;
        const oklch = convertColor({ color: result, space: "oklch" })!;
        expect(isInGamut(result)).toBe(true);
        expect(Math.abs(oklch.lightness - 0.9)).toBeLessThan(0.02);
        expect(oklch.chroma).toBeLessThan(0.1);
        expect(Math.abs(oklch.hue - 260)).toBeLessThan(10);
    });

    it("gives white and black at the ends of lightness", () => {
        expect(hex(clampToGamut("oklch(1 0.4 30)"))).toBe("#ffffff");
        expect(hex(clampToGamut("oklch(0 0.4 30)"))).toBe("#000000");
    });

    it("follows the CSS Color 4 search for a dark color", () => {
        const result = clampToGamut("oklch(0.032 0.174 208)")!;
        expect(result.red).toBe(0);
        expect(result.green).toBe(0);
        expect(result.blue).toBeCloseTo(5.1226, 3);
    });

    it("only clips a color that is just outside sRGB", () => {
        const color = "oklch(0.8733814195729792 0.17739307442680002 91.47371)";
        const result = clampToGamut(color)!;
        const clipped = parseColor(color)!;
        expect(result.green).toBeCloseTo(clipped.green, 6);
        expect(result.blue).toBeCloseTo(clipped.blue, 6);
    });

    it("finishes for huge values", () => {
        for (const color of [
            "oklab(0.5 1e102 -1e102)",
            "oklch(0.5 1e100 30)",
        ]) {
            expect(isInGamut(clampToGamut(color)!)).toBe(true);
        }
    });

    it("gives undefined for text that is not a color", () => {
        expect(clampToGamut("nope")).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
