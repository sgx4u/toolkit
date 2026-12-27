import { describe, expect, it } from "vitest";
import { getContrastRatio } from "../get-contrast-ratio/get-contrast-ratio.js";
import { parseColor } from "../parse-color/parse-color.js";
import { contrastRatio } from "../utils/contrast-ratio.util.js";
import { formatHex, toDisplayColor } from "../utils/display-color.util.js";
import { srgbToOklab } from "../utils/oklab.util.js";
import { createContrastScale } from "./create-contrast-scale.js";
import type { CreateContrastScaleArgumentsType } from "./create-contrast-scale.type.js";

/** Parses a result into channels, and throws when there is no result or it is not a color. */
function read(color: string | undefined): {
    red: number;
    green: number;
    blue: number;
} {
    const parsed = parseColor(color ?? "");
    if (!parsed) throw new Error(`Not a color: ${String(color)}`);

    return parsed;
}

/** A linear congruential generator so the random colors stay the same on every run. */
function createRandom(seed: number): () => number {
    let state = seed;

    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return state / 2 ** 32;
    };
}

describe("createContrastScale", () => {
    it("gives the results its documentation shows", () => {
        expect(
            createContrastScale({
                color: "#336699",
                background: "white",
                ratios: [3, 4.5, 7],
            }),
        ).toEqual(["#6499cf", "#477aae", "#285b8e"]);
        expect(
            createContrastScale({
                color: "#336699",
                background: "black",
                ratios: [4.5, 7],
            }),
        ).toEqual(["#4478ac", "#6599cf"]);
        expect(
            createContrastScale({
                color: "red",
                background: "white",
                ratios: [4.5, 22],
            }),
        ).toEqual(["#ee0000", undefined]);
        expect(
            createContrastScale({
                color: "nope",
                background: "white",
                ratios: [4.5],
            }),
        ).toBeUndefined();
    });

    it("darkens shades on a light background and lightens them on a dark one", () => {
        const onWhite = createContrastScale({
            color: "#336699",
            background: "white",
            ratios: [4.5],
        })![0]!;
        const onBlack = createContrastScale({
            color: "#336699",
            background: "black",
            ratios: [4.5],
        })![0]!;

        expect(
            getContrastRatio({ foreground: onWhite, background: "white" }),
        ).toBeGreaterThanOrEqual(4.5);
        expect(
            getContrastRatio({ foreground: onBlack, background: "black" }),
        ).toBeGreaterThanOrEqual(4.5);
        expect(read(onWhite).red).toBeLessThan(200);
        expect(read(onBlack).red).toBeGreaterThan(50);
    });

    it("gives undefined at a ratio the direction cannot reach, and for a ratio outside 1 to 21", () => {
        expect(
            createContrastScale({
                color: "red",
                background: "white",
                ratios: [4.5, 22, 0.5, 21],
            }),
        ).toEqual([
            expect.stringMatching(/^#[0-9a-f]{6}$/),
            undefined,
            undefined,
            "#000000",
        ]);
        expect(
            createContrastScale({
                color: "#808080",
                background: "#808080",
                ratios: [7],
            }),
        ).toEqual([undefined]);
    });

    it("returns an empty list for empty ratios", () => {
        expect(
            createContrastScale({
                color: "red",
                background: "white",
                ratios: [],
            }),
        ).toEqual([]);
    });

    it("returns undefined for a string that is not a color", () => {
        expect(
            createContrastScale({
                color: "nope",
                background: "white",
                ratios: [4.5],
            }),
        ).toBeUndefined();
        expect(
            createContrastScale({
                color: "red",
                background: "nope",
                ratios: [4.5],
            }),
        ).toBeUndefined();
    });

    it("returns undefined for a background that is not fully opaque", () => {
        expect(
            createContrastScale({
                color: "black",
                background: "rgba(255, 255, 255, 0.4)",
                ratios: [4.5],
            }),
        ).toBeUndefined();
    });

    it("keeps a gray gray and keeps the hue of a color", () => {
        const gray = read(
            createContrastScale({
                color: "#c8c8c8",
                background: "white",
                ratios: [4.5],
            })![0],
        );
        const red = read(
            createContrastScale({
                color: "red",
                background: "white",
                ratios: [4.5],
            })![0],
        );

        expect(gray.red).toBe(gray.green);
        expect(gray.green).toBe(gray.blue);
        expect(red.red).toBeGreaterThan(red.green);
        expect(red.red).toBeGreaterThan(red.blue);
    });

    it("meets each ratio and never lowers contrast when the ratio rises", () => {
        const random = createRandom(20261222);
        const ratios = [1.5, 3, 4.5, 7, 12];

        for (let index = 0; index < 24; index += 1) {
            const color = {
                red: Math.floor(random() * 256),
                green: Math.floor(random() * 256),
                blue: Math.floor(random() * 256),
            };
            const backgroundChannel = Math.floor(random() * 256);
            const background = {
                red: backgroundChannel,
                green: backgroundChannel,
                blue: backgroundChannel,
            };
            const shades = createContrastScale({
                color,
                background,
                ratios,
            })!;

            let previousContrast = 0;
            for (
                let ratioIndex = 0;
                ratioIndex < ratios.length;
                ratioIndex += 1
            ) {
                const shade = shades[ratioIndex];
                const ratio = ratios[ratioIndex]!;
                if (shade === undefined) continue;

                const contrast = getContrastRatio({
                    foreground: shade,
                    background,
                })!;
                expect(contrast).toBeGreaterThanOrEqual(ratio);
                expect(contrast).toBeGreaterThanOrEqual(previousContrast);
                previousContrast = contrast;
            }
        }
    });

    it("matches a lightness walk that keeps the closest passing shade", () => {
        const color = { red: 51, green: 102, blue: 153 };
        const background = { red: 255, green: 255, blue: 255 };
        const ratio = 4.5;
        const result = createContrastScale({
            color,
            background,
            ratios: [ratio],
        })![0]!;
        const hue = srgbToOklab(color);

        let bestHex: string | undefined;
        let bestContrast = 21;
        for (let step = 0; step <= 1000; step += 1) {
            const shade = toDisplayColor({
                ...hue,
                lightness: 1 - step / 1000,
            });
            const contrast = contrastRatio(shade, background);
            if (contrast >= ratio && contrast < bestContrast) {
                bestContrast = contrast;
                bestHex = formatHex(shade);
            }
        }

        expect(result).toBe(bestHex);
    });

    it("picks a shade whose contrast is close to the ratio", () => {
        const background = { red: 255, green: 255, blue: 255 };
        const shade = createContrastScale({
            color: "#336699",
            background,
            ratios: [4.5],
        })![0]!;
        const contrast = getContrastRatio({
            foreground: shade,
            background,
        })!;

        expect(contrast).toBeGreaterThanOrEqual(4.5);
        expect(contrast).toBeLessThan(4.7);
    });

    it("gives the shade nearest the background for a ratio of 1", () => {
        expect(
            createContrastScale({
                color: "#336699",
                background: "white",
                ratios: [1],
            }),
        ).toEqual(["#ffffff"]);
        expect(
            createContrastScale({
                color: "red",
                background: "white",
                ratios: [1],
            }),
        ).toEqual(["#ffffff"]);
    });

    it("starts at the shade nearest the background, on either side of it", () => {
        // The backgrounds lie between two shades of the path.
        expect(
            createContrastScale({
                color: "#3c3c3c",
                background: "#dfc762",
                ratios: [1],
            }),
        ).toEqual(["#c7c7c7"]);
        expect(
            createContrastScale({
                color: "#6cc146",
                background: "#010101",
                ratios: [1],
            }),
        ).toEqual(["#000100"]);
    });

    it("keeps a shade past a dip in contrast along a saturated color", () => {
        const [shade] = createContrastScale({
            color: "#0000ff",
            background: "#808080",
            ratios: [4.5],
        })!;
        const contrast = getContrastRatio({
            foreground: shade!,
            background: "#808080",
        })!;
        expect(contrast).toBeGreaterThanOrEqual(4.5);
        expect(contrast).toBeLessThan(4.51);
    });

    it("does not change its argument", () => {
        const input: CreateContrastScaleArgumentsType = Object.freeze({
            color: Object.freeze({ red: 51, green: 102, blue: 153 }),
            background: Object.freeze({ red: 255, green: 255, blue: 255 }),
            ratios: Object.freeze([3, 4.5]),
        });
        const first = createContrastScale(input);

        expect(createContrastScale(input)).toEqual(first);
        expect(input.ratios).toEqual([3, 4.5]);
    });

    it("blends a see-through color over the background first", () => {
        expect(
            createContrastScale({
                color: "rgb(51 102 153 / 50%)",
                background: "white",
                ratios: [4.5],
            }),
        ).toEqual(["#627991"]);
    });
});
