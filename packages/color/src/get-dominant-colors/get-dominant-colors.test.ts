import { describe, expect, it } from "vitest";
import { getDominantColors } from "./get-dominant-colors.js";

describe("getDominantColors", () => {
    const pixels = (...groups: [number, number[]][]) =>
        new Uint8ClampedArray(
            groups.flatMap(([count, rgba]) =>
                Array.from({ length: count }, () => rgba).flat(),
            ),
        );

    it("groups similar colors, the most common first", () => {
        const result = getDominantColors({
            pixels: pixels(
                [2, [0, 0, 255, 255]],
                [3, [250, 10, 10, 255]],
                [3, [240, 0, 0, 255]],
                [4, [0, 255, 0, 0]],
            ),
        })!;
        expect(result).toEqual([
            {
                color: { red: 245, green: 5, blue: 5, alpha: 1 },
                share: 0.75,
            },
            { color: { red: 0, green: 0, blue: 255, alpha: 1 }, share: 0.25 },
        ]);
    });

    it("gives at most count colors", () => {
        const image = pixels([2, [0, 0, 0, 255]], [1, [255, 255, 255, 255]]);
        expect(getDominantColors({ pixels: image, count: 1 })).toHaveLength(1);
        expect(getDominantColors({ pixels: image, count: 0 })).toEqual([]);
    });

    it("gives at most five colors by default", () => {
        const image = pixels(
            [1, [255, 0, 0, 255]],
            [1, [0, 255, 0, 255]],
            [1, [0, 0, 255, 255]],
            [1, [255, 255, 0, 255]],
            [1, [0, 0, 0, 255]],
            [1, [255, 255, 255, 255]],
        );
        expect(getDominantColors({ pixels: image, count: 9 })).toHaveLength(6);
        expect(getDominantColors({ pixels: image })).toHaveLength(5);
    });

    it("counts a pixel from half opacity", () => {
        expect(getDominantColors({ pixels: [1, 2, 3, 127] })).toEqual([]);
        expect(getDominantColors({ pixels: [1, 2, 3, 128] })).toHaveLength(1);
    });

    it("gives an empty list for an empty or see-through image", () => {
        expect(getDominantColors({ pixels: [] })).toEqual([]);
        expect(getDominantColors({ pixels: [1, 2, 3, 0] })).toEqual([]);
    });

    it("gives undefined when there is no answer", () => {
        expect(getDominantColors({ pixels: [1, 2, 3] })).toBeUndefined();
        for (const count of [-1, 1.5, Number.NaN]) {
            expect(getDominantColors({ pixels: [], count })).toBeUndefined();
        }
    });

    it("reads a large noisy image", () => {
        const image = new Uint8ClampedArray(4_000_000);
        for (let index = 0; index < image.length; index += 1) {
            image[index] =
                ((index * 2_654_435_761) % 256) |
                (255 * Number(index % 4 === 3));
        }
        expect(getDominantColors({ pixels: image })!.length).toBeGreaterThan(0);
    });
});
