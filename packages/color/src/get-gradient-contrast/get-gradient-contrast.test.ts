import { blendColors } from "../blend-colors/blend-colors.js";
import { describe, expect, it } from "vitest";
import { getContrastRatio } from "../get-contrast-ratio/get-contrast-ratio.js";
import { parseColor } from "../parse-color/parse-color.js";
import { contrastRatio } from "../utils/contrast-ratio.util.js";
import { getGradientContrast } from "./get-gradient-contrast.js";

describe("getGradientContrast", () => {
    it("matches getContrastRatio on a solid stop", () => {
        expect(
            getGradientContrast({
                foreground: "black",
                stops: ["white"],
            }),
        ).toEqual({ ratio: 21, stop: 0, fraction: 0 });
        expect(
            getGradientContrast({
                foreground: "#767676",
                stops: ["#ffffff", "#ffffff"],
            })!.ratio,
        ).toBe(
            getContrastRatio({
                foreground: "#767676",
                background: "#ffffff",
            }),
        );
    });

    it("measures a see-through text on a single stop as getContrastRatio does", () => {
        const foreground = "rgb(0 0 0 / 50%)";

        expect(getGradientContrast({ foreground, stops: ["white"] })).toEqual({
            ratio: getContrastRatio({ foreground, background: "white" }),
            stop: 0,
            fraction: 0,
        });
    });

    it("reports the end of a segment when the text matches that stop", () => {
        const result = getGradientContrast({
            foreground: "#ffffff",
            stops: ["#000000", "#ffffff"],
        })!;

        expect(result.ratio).toBe(1);
        expect(result.fraction).toBe(1);
        expect(
            getGradientContrast({
                foreground: "#ffffff",
                stops: ["#ffffff", "#000000"],
            }),
        ).toEqual({ ratio: 1, stop: 0, fraction: 0 });
    });

    it.each([
        ["rgb(138 231 36 / 0.21)", "#33dd71", "#af07e2", 0.9815],
        ["rgb(174 67 224 / 0.82)", "#64fe40", "#45041d", 0.5217],
    ])(
        "finds where the see-through text %s matches the gradient",
        (foreground, start, end, fraction) => {
            const result = getGradientContrast({
                foreground,
                stops: [start, end],
            })!;

            expect(result.ratio).toBeCloseTo(1, 6);
            expect(result.fraction).toBeCloseTo(fraction, 4);
        },
    );

    it("finds contrast 1 where the text luminance is crossed inside a segment", () => {
        const result = getGradientContrast({
            foreground: "#777777",
            stops: ["#000000", "#ffffff"],
        })!;

        expect(result.ratio).toBeCloseTo(1, 6);
        expect(result.fraction).toBeGreaterThan(0);
        expect(result.fraction).toBeLessThan(1);
    });

    it("reports the exact stop when the lowest contrast is at a stop", () => {
        const flat = { foreground: "black", stops: ["white", "white"] };
        const darker = { foreground: "black", stops: ["white", "#cccccc"] };
        const lighter = { foreground: "black", stops: ["#cccccc", "white"] };

        expect(getGradientContrast(flat)).toEqual({
            ratio: 21,
            stop: 0,
            fraction: 0,
        });
        expect(getGradientContrast(darker)!.fraction).toBe(1);
        expect(getGradientContrast(lighter)!.fraction).toBe(0);
    });

    it("finds a lowest contrast that lies between two stops", () => {
        const result = getGradientContrast({
            foreground: "black",
            stops: ["#ff0000", "#00ff00"],
        })!;
        const atRed = getContrastRatio({
            foreground: "black",
            background: "#ff0000",
        })!;

        expect(result.ratio).toBeLessThan(atRed);
        expect(result.fraction).toBeGreaterThan(0);
        expect(result.fraction).toBeLessThan(1);
    });

    it("matches dense sampling on several gradients", () => {
        const cases = [
            { foreground: "black", stops: ["#ffffff", "#000000"] },
            { foreground: "white", stops: ["#1e3a8a", "#fde047"] },
            { foreground: "#767676", stops: ["#ffffff", "#eeeeee", "#dddddd"] },
            { foreground: "red", stops: ["black", "white", "blue"] },
            {
                foreground: "rgba(0, 0, 0, 0.5)",
                stops: ["#ffffff", "#888888", "#000000"],
            },
        ] as const;

        for (const input of cases) {
            const result = getGradientContrast(input)!;
            const sampled = sampleLowest(input.foreground, input.stops, 400);
            expect(result.ratio).toBeLessThanOrEqual(sampled + 1e-6);
            expect(sampled - result.ratio).toBeLessThan(0.01);
        }
    });

    it("gives undefined when there is no stop", () => {
        expect(
            getGradientContrast({ foreground: "black", stops: [] }),
        ).toBeUndefined();
    });

    it("gives undefined when a stop is not fully opaque", () => {
        expect(
            getGradientContrast({
                foreground: "black",
                stops: ["#ffffff80"],
            }),
        ).toBeUndefined();
    });

    it("gives undefined when a string is not a color", () => {
        expect(
            getGradientContrast({
                foreground: "nope",
                stops: ["white"],
            }),
        ).toBeUndefined();
        expect(
            getGradientContrast({
                foreground: "black",
                stops: ["white", "nope"],
            }),
        ).toBeUndefined();
    });

    it("does not change its arguments", () => {
        const stops = Object.freeze(["white", "black"]);
        const options = Object.freeze({
            foreground: "gray",
            stops,
        });

        getGradientContrast(options);
        expect(stops).toEqual(["white", "black"]);
    });
});

/** Lowest contrast found by dense sampling of each sRGB segment. */
function sampleLowest(
    foreground: string,
    stops: readonly string[],
    sampleCount: number,
): number {
    const text = parseColor(foreground)!;
    const parsed = stops.map((stop) => parseColor(stop)!);
    if (parsed.length === 1) {
        return contrastRatio(
            blendColors({ foreground: text, background: parsed[0]! })!,
            parsed[0]!,
        );
    }

    let lowest = Number.POSITIVE_INFINITY;
    for (let stop = 0; stop < parsed.length - 1; stop += 1) {
        const start = parsed[stop]!;
        const end = parsed[stop + 1]!;
        for (let sample = 0; sample <= sampleCount; sample += 1) {
            const fraction = sample / sampleCount;
            const background = {
                red: start.red + (end.red - start.red) * fraction,
                green: start.green + (end.green - start.green) * fraction,
                blue: start.blue + (end.blue - start.blue) * fraction,
                alpha: 1,
            };
            lowest = Math.min(
                lowest,
                contrastRatio(
                    blendColors({ foreground: text, background: background })!,
                    background,
                ),
            );
        }
    }

    return lowest;
}
