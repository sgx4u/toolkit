import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import { isInGamut } from "./is-in-gamut.js";

describe("isInGamut", () => {
    it("tells sRGB colors from wider ones", () => {
        expect(isInGamut("#ff0000")).toBe(true);
        expect(isInGamut("white")).toBe(true);
        expect(isInGamut("oklch(0.7 0.4 150)")).toBe(false);
        expect(isInGamut({ red: 300, green: 0, blue: 0 })).toBe(false);
        expect(isInGamut("oklch(0.7 0.4 150 / 0)")).toBe(false);
        expect(isInGamut("rgb(255 0 0 / 50%)")).toBe(true);
        expect(isInGamut("nope")).toBeUndefined();
    });

    it("counts a written oklch of an sRGB color as inside", () => {
        for (let red = 0; red <= 255; red += 51) {
            for (let green = 0; green <= 255; green += 51) {
                for (let blue = 0; blue <= 255; blue += 51) {
                    const color = formatColor({
                        color: { red, green, blue },
                        format: "oklch",
                    })!;
                    expect(isInGamut(color), color).toBe(true);
                }
            }
        }
    });

    it("finds an oklch with fewer decimals just outside", () => {
        expect(isInGamut("oklch(0.628 0.2577 29.23)")).toBe(false);
        expect(isInGamut("oklch(0.62796 0.25768 29.23388)")).toBe(true);
    });
});
