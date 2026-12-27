import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { convertColor } from "../convert-color/convert-color.js";
import { getHarmonyColors } from "./get-harmony-colors.js";

describe("getHarmonyColors", () => {
    it.each([
        ["complementary", [0, 180]],
        ["analogous", [0, -30, 30]],
        ["triadic", [0, 120, 240]],
        ["split-complementary", [0, 150, 210]],
        ["tetradic", [0, 90, 180, 270]],
    ] as const)("turns the hues of %s", (harmony, angles) => {
        // A muted color stays inside sRGB at every hue.
        const color = "oklch(0.6 0.05 40)";
        const hues = getHarmonyColors({ color, harmony })!.map(
            (result) => convertColor({ color: result, space: "oklch" })!.hue,
        );
        expect(hues.map((hue) => Math.round(hue))).toEqual(
            angles.map((angle) => (40 + angle + 360) % 360),
        );
    });

    it("starts with the color itself", () => {
        expect(
            getHarmonyColors({
                color: "#336699",
                harmony: "complementary",
            })!.map(hex),
        ).toEqual(["#336699", "#865815"]);
    });

    it("gives the color itself without drift", () => {
        expect(
            getHarmonyColors({ color: "#79ff09", harmony: "triadic" })![0],
        ).toEqual({ red: 121, green: 255, blue: 9, alpha: 1 });
    });

    it("gives the same gray for every angle and keeps the alpha", () => {
        expect(
            getHarmonyColors({
                color: "rgb(128 128 128 / 0.5)",
                harmony: "triadic",
            })!.map((color) => formatColor({ color, format: "rgb" })),
        ).toEqual([
            "rgb(128 128 128 / 0.5)",
            "rgb(128 128 128 / 0.5)",
            "rgb(128 128 128 / 0.5)",
        ]);
    });

    it("gives undefined for text that is not a color", () => {
        expect(
            getHarmonyColors({ color: "nope", harmony: "triadic" }),
        ).toBeUndefined();
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
