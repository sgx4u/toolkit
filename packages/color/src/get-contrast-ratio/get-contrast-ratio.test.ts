import { blendColors } from "../blend-colors/blend-colors.js";
import { describe, expect, it } from "vitest";

import { getContrastRatio } from "./get-contrast-ratio.js";

describe("getContrastRatio", () => {
    it("gives 21 for black and white, in either order", () => {
        expect(
            getContrastRatio({ foreground: "black", background: "white" }),
        ).toBe(21);
        expect(
            getContrastRatio({ foreground: "white", background: "black" }),
        ).toBe(21);
    });

    it("gives 1 for a color on itself", () => {
        expect(
            getContrastRatio({ foreground: "#777777", background: "#777777" }),
        ).toBe(1);
        const color = { red: 12, green: 34, blue: 56, alpha: 1 };

        expect(getContrastRatio({ foreground: color, background: color })).toBe(
            1,
        );
    });

    it("matches the WCAG reference pairs", () => {
        const references: ReadonlyArray<readonly [string, string, number]> = [
            ["#767676", "#ffffff", 4.5422],
            ["#777777", "#ffffff", 4.4781],
            ["#ff0000", "#ffffff", 3.9985],
            ["#0000ff", "#ffffff", 8.5925],
            ["#808080", "#000000", 5.3172],
            ["#595959", "#ffffff", 7.0047],
        ];
        for (const [foreground, background, expected] of references) {
            expect(getContrastRatio({ foreground, background })).toBeCloseTo(
                expected,
                3,
            );
        }
    });

    it("does not round the ratio", () => {
        const ratio = getContrastRatio({
            foreground: "red",
            background: "white",
        });

        expect(ratio).toBeCloseTo(3.998476770753998, 10);
        expect(ratio).not.toBe(Math.round(ratio!));
    });

    it("gives the same ratio when the colors swap places", () => {
        const forward = getContrastRatio({
            foreground: "#112233",
            background: "hsl(200, 40%, 50%)",
        });
        const backward = getContrastRatio({
            foreground: "hsl(200, 40%, 50%)",
            background: "rgb(17, 34, 51)",
        });

        expect(forward).toBe(backward);
        expect(forward).toBeGreaterThan(1);
        expect(forward).toBeLessThan(21);
    });

    it("reads color objects and mixes them with strings", () => {
        expect(
            getContrastRatio({
                foreground: { red: 0, green: 0, blue: 0, alpha: 1 },
                background: "#fff",
            }),
        ).toBe(21);
    });

    it("treats a missing alpha as opaque", () => {
        expect(
            getContrastRatio({
                foreground: { red: 0, green: 0, blue: 0 },
                background: { red: 255, green: 255, blue: 255 },
            }),
        ).toBe(21);
    });

    it("reads an oklch color", () => {
        expect(
            getContrastRatio({
                foreground: "oklch(0 0 0)",
                background: "oklch(1 0 0)",
            }),
        ).toBeCloseTo(21, 2);
    });

    it("blends a see-through foreground over the background first", () => {
        const blended = getContrastRatio({
            foreground: { red: 255, green: 127.5, blue: 127.5 },
            background: "white",
        });

        expect(
            getContrastRatio({
                foreground: "rgba(255, 0, 0, 0.5)",
                background: "white",
            }),
        ).toBeCloseTo(blended!, 10);
        expect(
            getContrastRatio({
                foreground: "rgba(0, 0, 0, 0)",
                background: "#336699",
            }),
        ).toBe(1);
    });

    it("gives undefined when the background is not fully opaque", () => {
        expect(
            getContrastRatio({ foreground: "black", background: "#ffffff80" }),
        ).toBeUndefined();
        expect(
            getContrastRatio({
                foreground: "black",
                background: { red: 255, green: 255, blue: 255, alpha: 0.99 },
            }),
        ).toBeUndefined();
        expect(
            getContrastRatio({
                foreground: "black",
                background: "transparent",
            }),
        ).toBeUndefined();
    });

    it("gives undefined when a string is not a color", () => {
        expect(
            getContrastRatio({ foreground: "nope", background: "white" }),
        ).toBeUndefined();
        expect(
            getContrastRatio({ foreground: "black", background: "nope" }),
        ).toBeUndefined();
    });

    it("does not change the colors", () => {
        const foreground = Object.freeze({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 0.4,
        });
        const background = Object.freeze({
            red: 255,
            green: 255,
            blue: 255,
            alpha: 1,
        });

        expect(() =>
            getContrastRatio({ foreground, background }),
        ).not.toThrow();
        expect(foreground).toEqual({ red: 0, green: 0, blue: 0, alpha: 0.4 });
        expect(background).toEqual({
            red: 255,
            green: 255,
            blue: 255,
            alpha: 1,
        });
    });

    it("gives a background that the contrast functions accept", () => {
        const surface = { foreground: "#ffffff1a", background: "#111827" };
        const text = "#9ca3af";
        expect(
            getContrastRatio({
                foreground: text,
                background: surface.foreground,
            }),
        ).toBeUndefined();

        const card = blendColors(surface)!;

        expect(
            getContrastRatio({ foreground: text, background: card }),
        ).toBeCloseTo(5.240682, 5);
    });

    it("measures a see-through text the same before and after the blend", () => {
        const pair = {
            foreground: "rgb(20 40 60 / 70%)",
            background: "#eeeeee",
        };

        expect(
            getContrastRatio({ ...pair, foreground: blendColors(pair)! }),
        ).toBe(getContrastRatio(pair));
    });
});
