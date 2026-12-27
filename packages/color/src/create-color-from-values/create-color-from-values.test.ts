import { describe, expect, it } from "vitest";
import { convertColor } from "../convert-color/convert-color.js";
import { formatColor } from "../format-color/format-color.js";
import type { ColorSpaceType } from "../types/color-space.type.js";
import { createColorFromValues } from "./create-color-from-values.js";

const spaces: ColorSpaceType[] = ["rgb", "hsl", "hsv", "oklab", "oklch"];

describe("createColorFromValues", () => {
    it("reverses convertColor in every space", () => {
        for (const color of ["#336699", "#000000", "#ffffff", "#ff000080"]) {
            for (const space of spaces) {
                const values = convertColor({ color, space })!;
                const made = createColorFromValues({ space, values })!;
                expect(formatColor({ color: made, format: "hex" })).toBe(color);
            }
        }
    });

    it("converts hsv and hsl without drift", () => {
        expect(
            createColorFromValues({
                space: "hsv",
                values: { hue: 0, saturation: 50, value: 100 },
            }),
        ).toEqual({ red: 255, green: 127.5, blue: 127.5, alpha: 1 });
        const color = createColorFromValues({
            space: "hsl",
            values: { hue: 200, saturation: 40, lightness: 50, alpha: 0.25 },
        })!;
        const back = convertColor({ color, space: "hsl" })!;
        expect(back.hue).toBeCloseTo(200, 10);
        expect(back.alpha).toBe(0.25);
    });

    it("wraps a hue and clamps the other channels", () => {
        expect(
            createColorFromValues({
                space: "hsv",
                values: {
                    hue: -120,
                    saturation: 200,
                    value: 100,
                    alpha: 2,
                },
            }),
        ).toEqual({ red: 0, green: 0, blue: 255, alpha: 1 });
        expect(
            createColorFromValues({
                space: "rgb",
                values: { red: -1, green: 300, blue: 1.5, alpha: -1 },
            }),
        ).toEqual({ red: 0, green: 255, blue: 1.5, alpha: 0 });
    });

    it("maps an OK color outside sRGB as clampToGamut does", () => {
        const color = createColorFromValues({
            space: "oklch",
            values: { lightness: 0.7, chroma: 0.4, hue: 510 },
        })!;
        expect(formatColor({ color, format: "hex" })).toBe("#00c248");
    });

    it("reads only the channels of the space", () => {
        const picked = { hue: 0, saturation: 50, value: 100, label: "pink" };

        expect(createColorFromValues({ space: "hsv", values: picked })).toEqual(
            { red: 255, green: 127.5, blue: 127.5, alpha: 1 },
        );
    });

    it("gives undefined for a value that is not finite", () => {
        for (const wrong of [Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(
                createColorFromValues({
                    space: "hsl",
                    values: { hue: wrong, saturation: 1, lightness: 1 },
                }),
            ).toBeUndefined();
            expect(
                createColorFromValues({
                    space: "oklab",
                    values: { lightness: 0.5, a: 0, b: wrong },
                }),
            ).toBeUndefined();
            expect(
                createColorFromValues({
                    space: "rgb",
                    values: { red: 0, green: 0, blue: 0, alpha: wrong },
                }),
            ).toBeUndefined();
        }
    });
});
