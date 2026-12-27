import { describe, expect, it } from "vitest";

import { getRelativeLuminance } from "./get-relative-luminance.js";

describe("getRelativeLuminance", () => {
    it("gives 0 for black and 1 for white", () => {
        expect(getRelativeLuminance("#000000")).toBe(0);
        expect(getRelativeLuminance("black")).toBe(0);
        expect(getRelativeLuminance("#ffffff")).toBe(1);
        expect(getRelativeLuminance("white")).toBe(1);
    });

    it("weights the primary channels with the WCAG coefficients", () => {
        expect(getRelativeLuminance({ red: 255, green: 0, blue: 0 })).toBe(
            0.2126,
        );
        expect(getRelativeLuminance({ red: 0, green: 255, blue: 0 })).toBe(
            0.7152,
        );
        expect(getRelativeLuminance({ red: 0, green: 0, blue: 255 })).toBe(
            0.0722,
        );
    });

    it("gives a mid gray a value between 0 and 1", () => {
        expect(getRelativeLuminance("#808080")).toBeCloseTo(0.2159, 4);
        expect(getRelativeLuminance("#767676")).toBeCloseTo(0.1812, 4);
    });

    it("gives the same value for every spelling of one color", () => {
        const luminance = getRelativeLuminance("#ff0000");

        expect(getRelativeLuminance("rgb(255, 0, 0)")).toBe(luminance);
        expect(getRelativeLuminance("hsl(0, 100%, 50%)")).toBe(luminance);
        expect(getRelativeLuminance("red")).toBe(luminance);
    });

    it("reads an oklch color", () => {
        expect(getRelativeLuminance("oklch(1 0 0)")).toBeCloseTo(1, 3);
        expect(getRelativeLuminance("oklch(0 0 0)")).toBeCloseTo(0, 5);
    });

    it("reads a color object", () => {
        expect(
            getRelativeLuminance({ red: 255, green: 255, blue: 255, alpha: 1 }),
        ).toBe(1);
    });

    it("treats a missing alpha as opaque", () => {
        expect(getRelativeLuminance({ red: 255, green: 255, blue: 255 })).toBe(
            1,
        );
    });

    it("ignores the alpha", () => {
        expect(getRelativeLuminance("transparent")).toBe(0);
        expect(getRelativeLuminance("#00000000")).toBe(0);
        expect(getRelativeLuminance("#ffffff00")).toBe(1);
        expect(
            getRelativeLuminance({
                red: 255,
                green: 255,
                blue: 255,
                alpha: 0.2,
            }),
        ).toBe(1);
    });

    it("uses a straight line for the darkest channels, up to 0.04045", () => {
        // 10 / 255 is 0.0392, which is below 0.04045 and also below 0.03928.
        expect(
            getRelativeLuminance({ red: 10, green: 0, blue: 0 }),
        ).toBeCloseTo((0.2126 * (10 / 255)) / 12.92, 12);
        // 11 / 255 is 0.0431, which is above 0.04045 and takes the curve.
        expect(
            getRelativeLuminance({ red: 11, green: 0, blue: 0 }),
        ).toBeCloseTo(0.2126 * ((11 / 255 + 0.055) / 1.055) ** 2.4, 12);
    });

    it("gives undefined for a string that is not a color", () => {
        expect(getRelativeLuminance("nope")).toBeUndefined();
        expect(getRelativeLuminance("")).toBeUndefined();
        expect(getRelativeLuminance("currentcolor")).toBeUndefined();
    });

    it("does not change the color object", () => {
        const color = Object.freeze({
            red: 10,
            green: 20,
            blue: 30,
            alpha: 0.5,
        });

        expect(() => getRelativeLuminance(color)).not.toThrow();
        expect(color).toEqual({ red: 10, green: 20, blue: 30, alpha: 0.5 });
    });
});
