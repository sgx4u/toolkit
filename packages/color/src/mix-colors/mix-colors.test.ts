import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { convertColor } from "../convert-color/convert-color.js";
import { mixColors } from "./mix-colors.js";

describe("mixColors", () => {
    it("mixes white and black halfway in perceived lightness", () => {
        expect(hex(mixColors({ colors: ["white", "black"] }))).toBe("#636363");
        expect(
            hex(mixColors({ colors: ["white", "black"], space: "oklab" })),
        ).toBe("#636363");
    });

    it("mixes channels in srgb as CSS does", () => {
        expect(mixColors({ colors: ["red", "blue"], space: "srgb" })).toEqual({
            red: 127.5,
            green: 0,
            blue: 127.5,
            alpha: 1,
        });
    });

    it("turns the hue the short way", () => {
        // color-mix(in oklch, red, blue) is a purple.
        expect(hex(mixColors({ colors: ["red", "blue"] }))).toBe("#b700be");
    });

    it("takes no hue from a gray or the transparent keyword", () => {
        const pale = convertColor({
            color: mixColors({ colors: ["white", "blue"] })!,
            space: "oklch",
        })!;
        expect(Math.abs(pale.hue - 264)).toBeLessThan(2);
        expect(hex(mixColors({ colors: ["red", "transparent"] }))).toBe(
            "#ff000080",
        );
        expect(
            mixColors({ colors: ["transparent", "#ff000000"], space: "srgb" }),
        ).toEqual({ red: 127.5, green: 0, blue: 0, alpha: 0 });
    });

    it("turns the hue by weight, whatever the alpha", () => {
        const half = convertColor({
            color: mixColors({ colors: ["rgb(255 0 0 / 0.01)", "blue"] })!,
            space: "oklch",
        })!;
        // Halfway from red (29.23) to blue (264.05) the short way.
        expect(half.hue).toBeCloseTo(326.64, 0);
        expect(hex(mixColors({ colors: ["rgb(0 255 0 / 0)", "blue"] }))).toBe(
            "#00646e80",
        );
    });

    it.each([
        [0, 180, 90],
        [180, 0, 90],
        [30, 210, 120],
        [90, 270, 180],
        [270, 90, 180],
        [350, 10, 0],
    ])("mixes hues %d and %d to %d as CSS does", (first, second, hue) => {
        const mixed = convertColor({
            color: mixColors({
                colors: [
                    `oklch(0.6 0.05 ${first})`,
                    `oklch(0.6 0.05 ${second})`,
                ],
            })!,
            space: "oklch",
        })!;
        expect(((mixed.hue - hue + 540) % 360) - 180).toBeCloseTo(0, 2);
    });

    it("takes no hue from a color with a weight of 0", () => {
        for (const weights of [
            [0, 1, 0],
            [0, 0, 1],
        ]) {
            const colors = ["red", "blue", "blue"];
            expect(hex(mixColors({ colors, weights }))).toBe("#0000ff");
        }
        expect(
            hex(mixColors({ colors: ["blue", "red"], weights: [1, 0] })),
        ).toBe("#0000ff");
    });

    it("follows weights and mixes many colors", () => {
        expect(
            mixColors({
                colors: ["white", "black"],
                weights: [1, 0],
                space: "srgb",
            })!.red,
        ).toBe(255);
        expect(
            mixColors({
                colors: ["red", "lime", "blue"],
                space: "srgb",
            })!.green,
        ).toBeCloseTo(85, 8);
        const three = convertColor({
            color: mixColors({ colors: ["#f00", "#f00", "#f00"] })!,
            space: "rgb",
        })!;
        expect(hex(three)).toBe("#ff0000");
    });

    it("gives undefined when there is no answer", () => {
        const colors = ["red", "blue"];
        expect(mixColors({ colors: [] })).toBeUndefined();
        expect(mixColors({ colors: ["red", "nope"] })).toBeUndefined();
        for (const weights of [[1], [0, 0], [-1, 2], [Number.NaN, 1]]) {
            expect(mixColors({ colors, weights })).toBeUndefined();
        }
        expect(mixColors({ colors, weights: [1e308, 1e308] })).toBeUndefined();
    });

    it("mixes opaque colors to an opaque color inside its range", () => {
        for (const weights of [
            [1, 4, 1],
            [0.7, 0.2, 0.1],
            [1, 1, 1, 1, 1, 1],
        ]) {
            const colors = weights.map(() => "white");
            for (const space of ["srgb", "oklab", "oklch"] as const) {
                const mixed = mixColors({ colors, weights, space })!;
                expect(mixed.alpha).toBe(1);
                expect(mixed.red).toBeLessThanOrEqual(255);
            }
        }
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
