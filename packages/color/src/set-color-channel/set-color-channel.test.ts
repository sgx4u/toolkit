import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { desaturate } from "../desaturate/desaturate.js";
import { setColorChannel } from "./set-color-channel.js";

describe("setColorChannel", () => {
    it("tints a computed gray as it tints a written one", () => {
        const computed = desaturate({ color: "#336699", amount: 1 })!;
        for (const color of [computed, "#636363"]) {
            const tinted = setColorChannel({
                color,
                space: "hsl",
                channel: "saturation",
                value: 60,
            })!;
            expect(formatColor({ color: tinted, format: "hex" })).toBe(
                "#9e2828",
            );
        }
    });

    it("tints a gray pink in oklch", () => {
        const tinted = setColorChannel({
            color: "#808080",
            space: "oklch",
            channel: "chroma",
            value: 0.15,
        })!;
        expect(formatColor({ color: tinted, format: "hex" })).toBe("#c5537c");
    });

    it.each([
        ["hsl", "lightness", 80, "#b3cce6"],
        ["hsl", "hue", 570, "#336699"],
        ["hsv", "value", 100, "#55aaff"],
        ["rgb", "red", 255, "#ff6699"],
        ["rgb", "red", 999, "#ff6699"],
        ["oklab", "lightness", 2, "#ffffff"],
        ["oklch", "chroma", -1, "#636363"],
    ] as const)("sets %s %s to %d", (space, channel, value, expected) => {
        const result = setColorChannel({
            color: "#336699",
            space,
            channel,
            value,
        } as Parameters<typeof setColorChannel>[0]);
        if (channel === "chroma") {
            expect(result!.red).toBeCloseTo(result!.blue, 4);
        } else {
            expect(hex(result)).toBe(expected);
        }
    });

    it("gives a color inside sRGB for a huge chroma", () => {
        const result = setColorChannel({
            color: "red",
            space: "oklch",
            channel: "chroma",
            value: 1e200,
        });
        expect(hex(result)).toBe("#ff0000");
    });

    it("sets the alpha, inside 0 to 1", () => {
        const set = (value: number) =>
            setColorChannel({
                color: "red",
                space: "rgb",
                channel: "alpha",
                value,
            })!.alpha;
        expect(set(0.5)).toBe(0.5);
        expect(set(3)).toBe(1);
    });

    it("gives undefined for an unreadable color or number", () => {
        const change = { space: "rgb", channel: "red" } as const;
        expect(
            setColorChannel({ ...change, color: "nope", value: 1 }),
        ).toBeUndefined();
        expect(
            setColorChannel({ ...change, color: "red", value: Number.NaN }),
        ).toBeUndefined();
    });

    it.each([10, 30, 50, 70, 90])(
        "keeps black and white gray at a lightness of %s",
        (value) => {
            for (const color of ["black", "white"]) {
                const hsl = setColorChannel({
                    color,
                    space: "hsl",
                    channel: "lightness",
                    value,
                });
                const hsv = setColorChannel({
                    color,
                    space: "hsv",
                    channel: "value",
                    value,
                });

                for (const gray of [hsl, hsv]) {
                    expect(gray?.red).toBeCloseTo(value * 2.55, 9);
                    expect(gray?.green).toBe(gray?.red);
                    expect(gray?.blue).toBe(gray?.red);
                }
            }
        },
    );
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
