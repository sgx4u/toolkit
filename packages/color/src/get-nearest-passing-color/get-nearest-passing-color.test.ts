import { describe, expect, it } from "vitest";
import { parseColor } from "../parse-color/parse-color.js";
import { contrastRatio } from "../utils/contrast-ratio.util.js";
import { wcagThreshold } from "../utils/wcag-threshold.util.js";
import { getNearestPassingColor } from "./get-nearest-passing-color.js";
import type { GetNearestPassingColorArgumentsType } from "./get-nearest-passing-color.type.js";

const white = { red: 255, green: 255, blue: 255 };
const black = { red: 0, green: 0, blue: 0 };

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

describe("getNearestPassingColor", () => {
    it("returns a foreground that already passes as its own hex", () => {
        expect(
            getNearestPassingColor({
                foreground: "black",
                background: "white",
            }),
        ).toBe("#000000");
        expect(
            getNearestPassingColor({
                foreground: "#FFFFFF",
                background: "#000000",
                level: "AAA",
            }),
        ).toBe("#ffffff");
        expect(
            getNearestPassingColor({
                foreground: { red: 10.4, green: 10.6, blue: 0 },
                background: "white",
            }),
        ).toBe("#0a0b00");
    });

    it("darkens a foreground on a light background", () => {
        expect(
            getNearestPassingColor({ foreground: "red", background: "white" }),
        ).toBe("#ee0000");
        expect(
            getNearestPassingColor({
                foreground: "#c8c8c8",
                background: "white",
            }),
        ).toBe("#767676");
    });

    it("lightens a foreground on a dark background", () => {
        expect(
            getNearestPassingColor({
                foreground: "#202020",
                background: "black",
            }),
        ).toBe("#757575");
    });

    it("picks the lighter color when the two directions are almost the same change", () => {
        const channel = 82.4881573907133;

        expect(
            getNearestPassingColor({
                foreground: { red: channel, green: channel, blue: channel },
                background: { red: 92, green: 92, blue: 92 },
                usage: "large-text",
            }),
        ).toBe("#aeaeae");
    });

    it("picks the direction with the smaller lightness change", () => {
        const background = { red: 118, green: 118, blue: 118 };
        const darker = read(
            getNearestPassingColor({
                foreground: { red: 100, green: 100, blue: 100 },
                background,
            }),
        );
        const lighter = read(
            getNearestPassingColor({
                foreground: { red: 140, green: 140, blue: 140 },
                background,
            }),
        );

        expect(darker.red).toBeLessThan(100);
        expect(lighter.red).toBeGreaterThan(140);
    });

    it("gives the results its documentation shows", () => {
        expect(
            getNearestPassingColor({ foreground: "red", background: "white" }),
        ).toBe("#ee0000");
        expect(
            getNearestPassingColor({
                foreground: "#c8c8c8",
                background: "white",
                level: "AAA",
            }),
        ).toBe("#595959");
        expect(
            getNearestPassingColor({
                foreground: "#202020",
                background: "black",
            }),
        ).toBe("#757575");
        expect(
            getNearestPassingColor({
                foreground: "#808080",
                background: "#808080",
                level: "AAA",
            }),
        ).toBeUndefined();
    });

    it("measures the lightness change on the colors it can return", () => {
        // Toward black the nearest passing gray is #373737, toward white
        // #e1e1e1, and the lighter one is the smaller change in lightness.
        expect(
            getNearestPassingColor({
                foreground: "#878787",
                background: "#808080",
                usage: "large-text",
            }),
        ).toBe("#e1e1e1");
        expect(
            getNearestPassingColor({
                foreground: "#727272",
                background: "#767676",
            }),
        ).toBe("#fefefe");
    });

    it("returns a passing color where contrast dips along a saturated color", () => {
        const background = "#00ff00";
        const result = read(
            getNearestPassingColor({
                foreground: "#0033ff",
                background,
                level: "AAA",
            }),
        );

        expect(result).toMatchObject({ red: 0, green: 39, blue: 206 });
        expect(
            contrastRatio(result, parseColor(background)!),
        ).toBeGreaterThanOrEqual(7);
    });

    it("uses the threshold of each level", () => {
        const input = { foreground: "red", background: "white" };

        expect(getNearestPassingColor({ ...input, level: "AA" })).toBe(
            "#ee0000",
        );
        expect(getNearestPassingColor({ ...input, level: "AAA" })).toBe(
            "#b60000",
        );
    });

    it("uses the threshold of each usage", () => {
        const input = { foreground: "#999999", background: "white" };

        expect(getNearestPassingColor({ ...input, usage: "normal-text" })).toBe(
            "#767676",
        );
        expect(getNearestPassingColor({ ...input, usage: "large-text" })).toBe(
            "#949494",
        );
        expect(getNearestPassingColor({ ...input, usage: "non-text" })).toBe(
            "#949494",
        );
        expect(
            getNearestPassingColor({
                ...input,
                level: "AAA",
                usage: "large-text",
            }),
        ).toBe("#767676");
        expect(
            getNearestPassingColor({
                ...input,
                level: "AAA",
                usage: "non-text",
            }),
        ).toBe("#949494");
    });

    it("keeps a gray gray", () => {
        const result = read(
            getNearestPassingColor({
                foreground: "#c8c8c8",
                background: "white",
            }),
        );

        expect(result.red).toBe(result.green);
        expect(result.green).toBe(result.blue);
    });

    it("gives every gray an equal gray", () => {
        // The OKLab values of a gray carry rounding noise, which the search
        // must not turn into a tint such as #777776.
        for (const background of ["#050505", "#0b0b0b", "white"]) {
            for (let channel = 0; channel <= 255; channel += 1) {
                expect(
                    getNearestPassingColor({
                        foreground: {
                            red: channel,
                            green: channel,
                            blue: channel,
                        },
                        background,
                    }),
                ).toMatch(/^#([0-9a-f]{2})\1\1$/);
            }
        }
    });

    it("keeps the hue of a color", () => {
        const red = read(
            getNearestPassingColor({ foreground: "red", background: "white" }),
        );
        const blue = read(
            getNearestPassingColor({
                foreground: "#8888ff",
                background: "white",
            }),
        );

        expect(red.red).toBeGreaterThan(red.green);
        expect(red.red).toBeGreaterThan(red.blue);
        expect(blue.blue).toBeGreaterThan(blue.red);
        expect(blue.blue).toBeGreaterThan(blue.green);
    });

    it("keeps a color inside sRGB while it moves", () => {
        expect(
            getNearestPassingColor({
                foreground: "#00ff00",
                background: "white",
            }),
        ).toBe("#008a00");
        expect(
            getNearestPassingColor({
                foreground: "#0000ff",
                background: "#202040",
            }),
        ).toMatch(/^#[0-9a-f]{6}$/);
    });

    it("reads strings and channel objects the same", () => {
        expect(
            getNearestPassingColor({
                foreground: { red: 255, green: 0, blue: 0 },
                background: { red: 255, green: 255, blue: 255, alpha: 1 },
            }),
        ).toBe(
            getNearestPassingColor({ foreground: "red", background: "white" }),
        );
    });

    it("reads an oklch color string", () => {
        expect(
            getNearestPassingColor({
                foreground: "oklch(0.7 0.15 250)",
                background: "white",
            }),
        ).toBe("#1979ca");
    });

    it("blends a see-through foreground over the background first", () => {
        expect(
            getNearestPassingColor({
                foreground: "rgba(0, 0, 0, 0.95)",
                background: "white",
                level: "AAA",
            }),
        ).toBe("#0d0d0d");
        expect(
            getNearestPassingColor({
                foreground: "rgba(0, 0, 0, 0.3)",
                background: "white",
            }),
        ).toBe("#767676");
    });

    it("returns undefined for a string that is not a color", () => {
        expect(
            getNearestPassingColor({ foreground: "nope", background: "white" }),
        ).toBeUndefined();
        expect(
            getNearestPassingColor({ foreground: "red", background: "nope" }),
        ).toBeUndefined();
    });

    it("returns undefined for a background that is not fully opaque", () => {
        expect(
            getNearestPassingColor({
                foreground: "black",
                background: "rgba(255, 255, 255, 0.4)",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when neither black nor white reaches the threshold", () => {
        expect(
            getNearestPassingColor({
                foreground: "#808080",
                background: "#808080",
                level: "AAA",
            }),
        ).toBeUndefined();
    });

    it("returns a color that passes for a grid of pairs", () => {
        // About 2,600 calls: enough colors to cross every threshold both ways,
        // and few enough to finish well inside the time limit of a test.
        const steps = [0, 90, 170, 255];
        const colors = steps.flatMap((red) =>
            [0, 100, 255].flatMap((green) =>
                steps.map((blue) => ({ red, green, blue })),
            ),
        );
        const backgrounds = [
            ...steps.map((step) => ({ red: step, green: step, blue: step })),
            ...colors.filter((_, index) => index % 11 === 0),
        ];
        const levels = ["AA", "AAA"] as const;
        const usages = ["normal-text", "large-text", "non-text"] as const;

        for (const background of backgrounds) {
            for (const foreground of colors) {
                for (const level of levels) {
                    for (const usage of usages) {
                        const threshold = wcagThreshold(level, usage);
                        const result = getNearestPassingColor({
                            foreground,
                            background,
                            level,
                            usage,
                        });
                        const reachable =
                            contrastRatio(black, background) >= threshold ||
                            contrastRatio(white, background) >= threshold;

                        expect(result !== undefined).toBe(reachable);
                        if (result === undefined) continue;
                        expect(result).toMatch(/^#[0-9a-f]{6}$/);
                        expect(
                            contrastRatio(read(result), background),
                        ).toBeGreaterThanOrEqual(threshold);
                    }
                }
            }
        }
    });

    it("does not change its argument", () => {
        const input: GetNearestPassingColorArgumentsType = Object.freeze({
            foreground: Object.freeze({ red: 255, green: 128, blue: 0 }),
            background: Object.freeze({ red: 255, green: 255, blue: 255 }),
            level: "AAA",
        });
        const first = getNearestPassingColor(input);

        expect(getNearestPassingColor(input)).toBe(first);
        expect(input.foreground).toEqual({ red: 255, green: 128, blue: 0 });
    });
});
