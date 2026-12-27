import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { convertColor } from "../convert-color/convert-color.js";
import { createShades } from "./create-shades.js";

describe("createShades", () => {
    const steps = [
        50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
    ] as const;

    it.each(["#336699", "#ffffff", "#000000", "yellow", "#f5f5f7", "navy"])(
        "gets darker step by step and holds %s",
        (color) => {
            const shades = createShades(color)!;
            const lightness = steps.map(
                (step) =>
                    convertColor({ color: shades[step], space: "oklch" })!
                        .lightness,
            );
            for (let index = 1; index < lightness.length; index += 1) {
                expect(lightness[index]!).toBeLessThan(lightness[index - 1]!);
            }
            expect(steps.map((step) => hex(shades[step]))).toContain(
                hex(color),
            );
        },
    );

    it("puts the color at its nearest step and keeps grays gray", () => {
        expect(hex(createShades("#336699")![700])).toBe("#336699");
        const gray = createShades("#777777")![100];
        expect(gray.red).toBeCloseTo(gray.blue, 4);
    });

    it("raises the chroma to at most 1.25 times that of the color", () => {
        const chroma = (color: ColorInputType) =>
            convertColor({ color, space: "oklch" })!.chroma;
        const shades = createShades("#f5f5f7")!;
        const largest = Math.max(...steps.map((step) => chroma(shades[step])));

        expect(largest / chroma("#f5f5f7")).toBeCloseTo(1.25, 2);
    });

    it("keeps the alpha and gives undefined for no color", () => {
        expect(createShades("rgb(0 0 255 / 50%)")![50].alpha).toBe(0.5);
        expect(createShades("nope")).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
