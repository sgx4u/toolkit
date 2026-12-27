import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { convertColor } from "../convert-color/convert-color.js";
import { findConfusableColors } from "../find-confusable-colors/find-confusable-colors.js";
import { linearizeChannel } from "../utils/srgb.util.js";
import { createCategoricalPalette } from "./create-categorical-palette.js";

describe("createCategoricalPalette", () => {
    it("makes different colors of equal lightness", () => {
        const palette = createCategoricalPalette({ count: 8 })!;
        expect(new Set(palette.map(hex)).size).toBe(8);
        for (const color of palette) {
            const { lightness } = convertColor({ color, space: "oklch" })!;
            expect(Math.abs(lightness - 0.65)).toBeLessThan(0.03);
        }
        expect(
            findConfusableColors({ colors: palette, visions: ["normal"] }),
        ).toEqual([]);
    });

    it("keeps the first colors when the palette grows", () => {
        expect(createCategoricalPalette({ count: 8 })!.slice(0, 3)).toEqual(
            createCategoricalPalette({ count: 3 }),
        );
        expect(createCategoricalPalette({ count: 3 })!.map(hex)).toEqual([
            "#3a93e6",
            "#db665a",
            "#00ab78",
        ]);
    });

    it("takes the lightness, chroma and first hue", () => {
        const [first] = createCategoricalPalette({
            count: 1,
            lightness: 0.5,
            chroma: -1,
            hue: 100,
        })!;
        expect(first!.red).toBeCloseTo(first!.blue, 4);
    });

    it("keeps every color-blind safe pair apart", () => {
        const palette = createCategoricalPalette({
            count: 8,
            colorBlindSafe: true,
        })!;
        expect(
            findConfusableColors({
                colors: palette,
                visions: ["normal", "protanopia", "deuteranopia", "tritanopia"],
                threshold: 15,
            }),
        ).toEqual([]);
        expect(
            findConfusableColors({
                colors: palette.map((color) => hex(color)!),
                visions: ["protanopia", "deuteranopia", "tritanopia"],
            }),
        ).toEqual([]);
    });

    it("gives color-blind safe colors that show on white and black", () => {
        for (const color of createCategoricalPalette({
            count: 8,
            colorBlindSafe: true,
        })!) {
            const luminance =
                0.2126 * linearizeChannel(color.red) +
                0.7152 * linearizeChannel(color.green) +
                0.0722 * linearizeChannel(color.blue);
            expect(1.05 / (luminance + 0.05)).toBeGreaterThanOrEqual(3);
            expect((luminance + 0.05) / 0.05).toBeGreaterThanOrEqual(3);
        }
    });

    it("starts a larger color-blind safe palette with the smaller one", () => {
        const all = createCategoricalPalette({
            count: 8,
            colorBlindSafe: true,
        })!;
        for (let count = 0; count <= 8; count += 1) {
            expect(
                createCategoricalPalette({ count, colorBlindSafe: true }),
            ).toEqual(all.slice(0, count));
        }
        expect(all.slice(0, 3).map(hex)).toEqual([
            "#690fff",
            "#b40f00",
            "#00a596",
        ]);
    });

    it("gives no color-blind safe palette past eight colors", () => {
        for (const count of [9, -1, 2.5, Number.NaN]) {
            expect(
                createCategoricalPalette({ count, colorBlindSafe: true }),
            ).toBeUndefined();
        }
    });

    it("gives undefined when there is no answer", () => {
        expect(createCategoricalPalette({ count: 0 })).toEqual([]);
        expect(createCategoricalPalette({ count: -1 })).toBeUndefined();
        expect(createCategoricalPalette({ count: 10_000 })).toHaveLength(
            10_000,
        );
        expect(createCategoricalPalette({ count: 10_001 })).toBeUndefined();
        expect(createCategoricalPalette({ count: 1e9 })).toBeUndefined();
        expect(
            createCategoricalPalette({ count: 2, hue: Number.NaN }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
