import { describe, expect, it } from "vitest";
import { parseColor } from "../parse-color/parse-color.js";
import { linearizeChannel, encodeChannel } from "../utils/srgb.util.js";
import { simulateColorBlindness } from "./simulate-color-blindness.js";

const protanopia = [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882,
    -0.048116, 1.051998,
] as const;

describe("simulateColorBlindness", () => {
    it("returns the color as read when severity is 0", () => {
        expect(
            simulateColorBlindness({
                color: "#336699",
                vision: "protanopia",
                severity: 0,
            }),
        ).toEqual({ red: 51, green: 102, blue: 153, alpha: 1 });
    });

    it("matches an independent Machado multiply for protanopia at severity 1", () => {
        const color = parseColor("#cc4422")!;
        const simulated = simulateColorBlindness({
            color,
            vision: "protanopia",
        })!;
        const expected = applyMatrix(color, protanopia);

        expect(simulated.red).toBeCloseTo(expected.red, 8);
        expect(simulated.green).toBeCloseTo(expected.green, 8);
        expect(simulated.blue).toBeCloseTo(expected.blue, 8);
        expect(simulated.alpha).toBe(1);
    });

    it("leaves a gray almost unchanged under the three dichromacies", () => {
        for (const vision of [
            "protanopia",
            "deuteranopia",
            "tritanopia",
        ] as const) {
            const simulated = simulateColorBlindness({
                color: "#808080",
                vision,
            })!;
            expect(simulated.red).toBeCloseTo(128, 0);
            expect(simulated.green).toBeCloseTo(128, 0);
            expect(simulated.blue).toBeCloseTo(128, 0);
        }
    });

    it("turns a color gray under achromatopsia at severity 1", () => {
        const simulated = simulateColorBlindness({
            color: "#ff0000",
            vision: "achromatopsia",
        })!;

        expect(simulated.red).toBeCloseTo(simulated.green, 8);
        expect(simulated.green).toBeCloseTo(simulated.blue, 8);
    });

    it("moves a color toward its gray in linear light under achromatopsia", () => {
        const simulated = simulateColorBlindness({
            color: "#ff0000",
            vision: "achromatopsia",
            severity: 0.25,
        })!;

        expect(simulated.red).toBeCloseTo(
            encodeChannel(0.75 + 0.25 * 0.2126),
            8,
        );
        expect(simulated.green).toBeCloseTo(encodeChannel(0.25 * 0.2126), 8);
        expect(simulated.blue).toBeCloseTo(encodeChannel(0.25 * 0.2126), 8);
    });

    it("blends toward the full deficiency between 0 and 1", () => {
        const mild = simulateColorBlindness({
            color: "#ff0000",
            vision: "deuteranopia",
            severity: 0.5,
        })!;
        const full = simulateColorBlindness({
            color: "#ff0000",
            vision: "deuteranopia",
            severity: 1,
        })!;
        const none = simulateColorBlindness({
            color: "#ff0000",
            vision: "deuteranopia",
            severity: 0,
        })!;

        expect(mild.red).not.toBeCloseTo(none.red, 2);
        expect(mild.red).not.toBeCloseTo(full.red, 2);
    });

    it("uses the nearest end for a severity outside 0 to 1", () => {
        const simulate = (severity: number) =>
            simulateColorBlindness({
                color: "#cc4422",
                vision: "tritanopia",
                severity,
            });

        expect(simulate(5)).toEqual(simulate(1));
        expect(simulate(-5)).toEqual(simulate(0));
    });

    it("gives undefined for a severity of NaN", () => {
        expect(
            simulateColorBlindness({
                color: "#cc4422",
                vision: "tritanopia",
                severity: Number.NaN,
            }),
        ).toBeUndefined();
    });

    it("keeps alpha", () => {
        expect(
            simulateColorBlindness({
                color: "rgb(0 0 255 / 50%)",
                vision: "tritanopia",
            })!.alpha,
        ).toBe(0.5);
    });

    it("gives undefined for a string that is not a color", () => {
        expect(
            simulateColorBlindness({ color: "nope", vision: "protanopia" }),
        ).toBeUndefined();
    });

    it("does not change the color", () => {
        const color = Object.freeze({
            red: 10,
            green: 20,
            blue: 30,
            alpha: 0.4,
        });

        simulateColorBlindness({ color, vision: "protanopia" });
        expect(color).toEqual({ red: 10, green: 20, blue: 30, alpha: 0.4 });
    });
});

/** Applies a 3×3 matrix in linear sRGB and encodes the result, independently of the package helper. */
function applyMatrix(
    color: { red: number; green: number; blue: number },
    matrix: readonly number[],
): { red: number; green: number; blue: number } {
    const red = linearizeChannel(color.red);
    const green = linearizeChannel(color.green);
    const blue = linearizeChannel(color.blue);

    return {
        red: encodeChannel(
            matrix[0]! * red + matrix[1]! * green + matrix[2]! * blue,
        ),
        green: encodeChannel(
            matrix[3]! * red + matrix[4]! * green + matrix[5]! * blue,
        ),
        blue: encodeChannel(
            matrix[6]! * red + matrix[7]! * green + matrix[8]! * blue,
        ),
    };
}
