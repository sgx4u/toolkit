import { describe, expect, expectTypeOf, it } from "vitest";
import { getContrastRatio } from "../get-contrast-ratio/get-contrast-ratio.js";
import { meetsWcagContrast } from "../meets-wcag-contrast/meets-wcag-contrast.js";
import type { RgbColorType } from "../types/color.type.js";
import { getMostReadableColor } from "./get-most-readable-color.js";

describe("getMostReadableColor", () => {
    it.each([
        ["#1e3a8a", "#ffffff"],
        ["#fde047", "#000000"],
        ["black", "#ffffff"],
        ["white", "#000000"],
        ["oklch(0.3 0.1 260)", "#ffffff"],
        ["hsl(50 90% 70%)", "#000000"],
    ])("chooses between black and white on %s", (background, expected) => {
        expect(getMostReadableColor({ background })).toBe(expected);
    });

    it("chooses black or white, whichever has the higher ratio, for a grid of backgrounds", () => {
        for (const red of [0, 60, 120, 180, 255]) {
            for (const green of [0, 60, 120, 180, 255]) {
                for (const blue of [0, 60, 120, 180, 255]) {
                    const background = { red, green, blue };
                    const onBlack = getContrastRatio({
                        foreground: "#000000",
                        background,
                    })!;
                    const onWhite = getContrastRatio({
                        foreground: "#ffffff",
                        background,
                    })!;

                    expect(getMostReadableColor({ background })).toBe(
                        onBlack >= onWhite ? "#000000" : "#ffffff",
                    );
                }
            }
        }
    });

    it("returns the candidate with the highest contrast, as it was passed", () => {
        expect(
            getMostReadableColor({
                background: "white",
                candidates: ["#94a3b8", "#475569", "#e2e8f0"],
            }),
        ).toBe("#475569");
        expect(
            getMostReadableColor({
                background: "#0f172a",
                candidates: ["RED", " navy ", "Gold"],
            }),
        ).toBe("Gold");
    });

    it("returns a color object candidate itself", () => {
        const dark: RgbColorType = { red: 20, green: 20, blue: 20 };
        const light: RgbColorType = { red: 240, green: 240, blue: 240 };

        expect(
            getMostReadableColor({
                background: "white",
                candidates: [light, dark],
            }),
        ).toBe(dark);
    });

    it("returns the best candidate even when it is below a WCAG threshold", () => {
        const best = getMostReadableColor({
            background: "white",
            candidates: ["#dddddd", "#cccccc"],
        });

        expect(best).toBe("#cccccc");
        expect(
            meetsWcagContrast({ foreground: "#cccccc", background: "white" }),
        ).toBe(false);
    });

    it("returns the first of two candidates with the same contrast", () => {
        expect(
            getMostReadableColor({
                background: "white",
                candidates: ["#333", "#333333", "rgb(51 51 51)"],
            }),
        ).toBe("#333");
    });

    it("returns a candidate that equals the background when it is the only one", () => {
        expect(
            getMostReadableColor({ background: "red", candidates: ["red"] }),
        ).toBe("red");
    });

    it("blends a see-through candidate over the background before comparing", () => {
        expect(
            getMostReadableColor({
                background: "white",
                candidates: ["rgba(0, 0, 0, 0.3)", "#555555"],
            }),
        ).toBe("#555555");
        expect(
            getMostReadableColor({
                background: "white",
                candidates: ["rgba(0, 0, 0, 0.9)", "#555555"],
            }),
        ).toBe("rgba(0, 0, 0, 0.9)");
    });

    it.each([
        ["one candidate is not a color", "white", ["#777777", "nope"]],
        ["the first candidate is not a color", "white", ["", "#777777"]],
        ["there is no candidate", "white", []],
        ["the background is not a color", "nope", ["black", "white"]],
        ["the background is see-through", "#ffffff80", ["black", "white"]],
    ])("returns undefined when %s", (_case, background, candidates) => {
        expect(
            getMostReadableColor({ background, candidates }),
        ).toBeUndefined();
    });

    it("returns undefined for a background with no answer, with the default candidates", () => {
        expect(getMostReadableColor({ background: "nope" })).toBeUndefined();
        expect(
            getMostReadableColor({ background: "#ffffff80" }),
        ).toBeUndefined();
    });

    it("does not change its arguments", () => {
        const candidates = Object.freeze(["#111111", "#eeeeee"]);
        const options = Object.freeze({
            background: Object.freeze({ red: 250, green: 250, blue: 250 }),
            candidates,
        });

        expect(getMostReadableColor(options)).toBe("#111111");
    });

    it("types the result as the candidate type", () => {
        expectTypeOf(
            getMostReadableColor({ background: "white" }),
        ).toEqualTypeOf<string | undefined>();
        expectTypeOf(
            getMostReadableColor({
                background: "white",
                candidates: [{ red: 0, green: 0, blue: 0 }],
            }),
        ).toEqualTypeOf<
            { red: number; green: number; blue: number } | undefined
        >();
    });

    it("types the result as string or candidate when candidates may be missing", () => {
        function choose(candidates?: readonly RgbColorType[]) {
            return getMostReadableColor({ background: "white", candidates });
        }

        expectTypeOf(choose).returns.toEqualTypeOf<
            RgbColorType | string | undefined
        >();
        expect(choose()).toBe("#000000");
        expectTypeOf(
            getMostReadableColor({
                background: "white",
                candidates: undefined,
            }),
        ).toEqualTypeOf<string | undefined>();
    });

    it("types a default color as a string where a string is expected", () => {
        const color: string | undefined = getMostReadableColor({
            background: "white",
        });

        expect(color).toBe("#000000");
    });

    it("does not type a default color as a color object", () => {
        // @ts-expect-error without candidates the result is a string
        const color: RgbColorType | undefined = getMostReadableColor({
            background: "white",
        });

        expect(color).toBe("#000000");
    });
});
