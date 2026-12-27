import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { desaturate } from "../desaturate/desaturate.js";
import { convertColor } from "./convert-color.js";

describe("convertColor", () => {
    it.each(["hsl", "hsv"] as const)(
        "gives a computed gray no hue or saturation in %s",
        (space) => {
            const gray = desaturate({ color: "#336699", amount: 1 })!;
            const nearWhite = "oklch(0.9999999999999999 0 0)";
            for (const color of [gray, nearWhite]) {
                expect(convertColor({ color, space })).toMatchObject({
                    hue: 0,
                    saturation: 0,
                });
            }
        },
    );

    it("gives no hue to a gray whose channels differ by rounding noise", () => {
        const color = {
            red: 7.592473638795837,
            green: 7.592473638795832,
            blue: 7.592473638795833,
        };
        expect(convertColor({ color, space: "hsl" })).toMatchObject({
            hue: 0,
            saturation: 0,
        });
    });

    it("keeps an hsl saturation at most 100", () => {
        expect(
            convertColor({ color: "#ffe4d5", space: "hsl" })!.saturation,
        ).toBe(100);
    });

    it("keeps a hue under 360", () => {
        const color = { red: 255, green: 100, blue: 100.00000000000001 };
        expect(convertColor({ color, space: "hsl" })!.hue).toBe(0);
    });

    it.each([
        ["red", 0.62796, 0.25768, 29.234],
        ["lime", 0.86644, 0.29483, 142.495],
        ["blue", 0.45201, 0.31321, 264.052],
    ])("gives the published OKLCH of %s", (color, lightness, chroma, hue) => {
        const result = convertColor({ color, space: "oklch" })!;
        expect(result.lightness).toBeCloseTo(lightness, 4);
        expect(result.chroma).toBeCloseTo(chroma, 4);
        expect(result.hue).toBeCloseTo(hue, 2);
    });

    it("gives OKLab, HSL, HSV and RGB with the alpha", () => {
        const oklab = convertColor({ color: "red", space: "oklab" })!;
        expect(oklab.a).toBeCloseTo(0.22486, 4);
        expect(oklab.b).toBeCloseTo(0.12585, 4);
        expect(convertColor({ color: "#ff0000", space: "hsl" })).toEqual({
            hue: 0,
            saturation: 100,
            lightness: 50,
            alpha: 1,
        });
        const hsv = convertColor({
            color: "rgb(51 102 153 / 0.5)",
            space: "hsv",
        })!;
        expect(hsv.hue).toBeCloseTo(210, 8);
        expect(hsv.saturation).toBeCloseTo(66.6667, 3);
        expect(hsv.value).toBeCloseTo(60, 8);
        expect(hsv.alpha).toBe(0.5);
        expect(
            convertColor({ color: "hsl(120 100% 25%)", space: "rgb" }),
        ).toEqual({ red: 0, green: 127.5, blue: 0, alpha: 1 });
    });

    it("keeps a color outside sRGB in oklch and maps it for rgb", () => {
        const color = "oklch(0.7 0.4 150)";
        expect(convertColor({ color, space: "oklch" })!.chroma).toBeCloseTo(
            0.4,
            10,
        );
        const rgb = convertColor({ color, space: "rgb" })!;
        expect(hex(rgb)).toBe("#00c248");
    });

    it("keeps the a and b of an oklab color outside sRGB", () => {
        expect(
            convertColor({
                color: " OKLAB(50% -100% 0.5 / 25%) ",
                space: "oklab",
            }),
        ).toEqual({ lightness: 0.5, a: -0.4, b: 0.5, alpha: 0.25 });
    });

    it("gives a gray hue 0", () => {
        expect(convertColor({ color: "white", space: "oklch" })!.hue).toBe(0);
        expect(convertColor({ color: "#777", space: "hsv" })!.hue).toBe(0);
    });

    it("gives undefined for text that is not a color", () => {
        expect(convertColor({ color: "nope", space: "rgb" })).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
