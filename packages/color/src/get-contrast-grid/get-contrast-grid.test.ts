import { describe, expect, it } from "vitest";
import { getContrastRatio } from "../get-contrast-ratio/get-contrast-ratio.js";
import { getWcagContrastLevel } from "../get-wcag-contrast-level/get-wcag-contrast-level.js";
import { getContrastGrid } from "./get-contrast-grid.js";

describe("getContrastGrid", () => {
    it("lists every ordered pair with its ratio and WCAG level", () => {
        expect(
            getContrastGrid({
                foregrounds: ["black", "white"],
                backgrounds: ["white", "black"],
            }),
        ).toEqual([
            {
                foreground: "black",
                background: "white",
                ratio: 21,
                level: "AAA",
            },
            {
                foreground: "white",
                background: "white",
                ratio: 1,
                level: "fail",
            },
            {
                foreground: "black",
                background: "black",
                ratio: 1,
                level: "fail",
            },
            {
                foreground: "white",
                background: "black",
                ratio: 21,
                level: "AAA",
            },
        ]);
    });

    it("matches getContrastRatio and getWcagContrastLevel for each pair", () => {
        const foregrounds = ["#767676", "#595959", "red"] as const;
        const backgrounds = ["#ffffff", "#000000"] as const;
        const grid = getContrastGrid({
            foregrounds,
            backgrounds,
            usage: "large-text",
        })!;

        expect(grid).toHaveLength(6);
        for (const row of grid) {
            expect(row.ratio).toBe(
                getContrastRatio({
                    foreground: row.foreground,
                    background: row.background,
                }),
            );
            expect(row.level).toBe(
                getWcagContrastLevel({
                    foreground: row.foreground,
                    background: row.background,
                    usage: "large-text",
                }),
            );
        }
    });

    it("uses normal text when usage is left out", () => {
        expect(
            getContrastGrid({
                foregrounds: ["#767676"],
                backgrounds: ["#ffffff"],
            }),
        ).toEqual([
            {
                foreground: "#767676",
                background: "#ffffff",
                ratio: getContrastRatio({
                    foreground: "#767676",
                    background: "#ffffff",
                }),
                level: "AA",
            },
        ]);
        expect(
            getContrastGrid({
                foregrounds: ["#767676"],
                backgrounds: ["#ffffff"],
                usage: "large-text",
            })![0]!.level,
        ).toBe("AAA");
    });

    it("rates AA, AAA and fail for the usage", () => {
        const grid = getContrastGrid({
            foregrounds: ["#595959", "#767676", "#959595"],
            backgrounds: ["#ffffff"],
        })!;

        expect(grid.map((row) => row.level)).toEqual(["AAA", "AA", "fail"]);
    });

    it("holds non-text to 3 at the AAA rating", () => {
        expect(
            getContrastGrid({
                foregrounds: ["#949494"],
                backgrounds: ["#ffffff"],
                usage: "non-text",
            })![0]!.level,
        ).toBe("AAA");
    });

    it("returns the colors as they were passed", () => {
        const foreground = { red: 0, green: 0, blue: 0 };
        const background = { red: 255, green: 255, blue: 255 };
        const grid = getContrastGrid({
            foregrounds: [foreground],
            backgrounds: [background],
        })!;

        expect(grid[0]!.foreground).toBe(foreground);
        expect(grid[0]!.background).toBe(background);
        expect(grid[0]!.ratio).toBe(21);
    });

    it("gives an empty list when either side is empty", () => {
        expect(
            getContrastGrid({ foregrounds: [], backgrounds: ["white"] }),
        ).toEqual([]);
        expect(
            getContrastGrid({ foregrounds: ["black"], backgrounds: [] }),
        ).toEqual([]);
    });

    it("blends a see-through foreground over each background first", () => {
        const grid = getContrastGrid({
            foregrounds: ["rgba(0, 0, 0, 0.5)"],
            backgrounds: ["white"],
        })!;

        expect(grid[0]!.ratio).toBe(
            getContrastRatio({
                foreground: "rgba(0, 0, 0, 0.5)",
                background: "white",
            }),
        );
    });

    it("gives undefined when a string is not a color", () => {
        expect(
            getContrastGrid({
                foregrounds: ["black", "nope"],
                backgrounds: ["white"],
            }),
        ).toBeUndefined();
        expect(
            getContrastGrid({
                foregrounds: ["black"],
                backgrounds: ["white", "nope"],
            }),
        ).toBeUndefined();
        expect(
            getContrastGrid({
                foregrounds: [`${"x".repeat(10_000)}`],
                backgrounds: ["white"],
            }),
        ).toBeUndefined();
    });

    it("gives undefined when a background is not fully opaque", () => {
        expect(
            getContrastGrid({
                foregrounds: ["black"],
                backgrounds: ["#ffffff80"],
            }),
        ).toBeUndefined();
        expect(
            getContrastGrid({
                foregrounds: ["black"],
                backgrounds: [{ red: 255, green: 255, blue: 255, alpha: 0.99 }],
            }),
        ).toBeUndefined();
    });

    it("does not change its arguments", () => {
        const foregrounds = Object.freeze([
            Object.freeze({ red: 0, green: 0, blue: 0, alpha: 0.4 }),
        ]);
        const backgrounds = Object.freeze(["white"]);
        const options = Object.freeze({
            foregrounds,
            backgrounds,
            usage: "normal-text" as const,
        });

        expect(getContrastGrid(options)).toHaveLength(1);
        expect(foregrounds[0]).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 0.4,
        });
    });
});
