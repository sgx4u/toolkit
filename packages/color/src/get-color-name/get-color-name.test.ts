import { describe, expect, it } from "vitest";
import { getColorName } from "./get-color-name.js";

describe("getColorName", () => {
    it.each([
        ["#ff0000", "red"],
        ["#fe6347", "tomato"],
        ["#808080", "gray"],
        ["#00ffff", "aqua"],
        ["#663398", "rebeccapurple"],
        ["#010101", "black"],
        ["oklch(1 0 0)", "white"],
    ])("names %s %s", (color, name) => {
        expect(getColorName(color)).toBe(name);
    });

    it("brings a color outside sRGB inside first, and ignores alpha", () => {
        expect(getColorName("oklch(0.7 0.4 150)")).toBe("limegreen");
        expect(getColorName("rgb(255 0 0 / 10%)")).toBe("red");
    });

    it("gives undefined for text that is not a color", () => {
        expect(getColorName("nope")).toBeUndefined();
    });
});
