import { describe, expect, it } from "vitest";
import { meetsWcagContrast } from "./meets-wcag-contrast.js";

const white = "#ffffff";

describe("meetsWcagContrast", () => {
    it("passes black on white for every level and usage", () => {
        for (const level of ["AA", "AAA"] as const) {
            for (const usage of [
                "normal-text",
                "large-text",
                "non-text",
            ] as const) {
                expect(
                    meetsWcagContrast({
                        foreground: "black",
                        background: "white",
                        level,
                        usage,
                    }),
                ).toBe(true);
            }
        }
    });

    it("fails a color on itself", () => {
        expect(
            meetsWcagContrast({ foreground: "#445566", background: "#445566" }),
        ).toBe(false);
    });

    it("uses AA and normal text when level and usage are left out", () => {
        expect(
            meetsWcagContrast({ foreground: "#767676", background: white }),
        ).toBe(true);
        expect(
            meetsWcagContrast({ foreground: "#777777", background: white }),
        ).toBe(false);
    });

    it("holds AA normal text to 4.5 without rounding", () => {
        const options = {
            background: white,
            level: "AA",
            usage: "normal-text",
        } as const;
        expect(meetsWcagContrast({ ...options, foreground: "#767676" })).toBe(
            true,
        );
        expect(meetsWcagContrast({ ...options, foreground: "#777777" })).toBe(
            false,
        );
    });

    it("holds AAA normal text to 7", () => {
        const options = {
            background: white,
            level: "AAA",
            usage: "normal-text",
        } as const;
        expect(meetsWcagContrast({ ...options, foreground: "#595959" })).toBe(
            true,
        );
        expect(meetsWcagContrast({ ...options, foreground: "#5a5a5a" })).toBe(
            false,
        );
    });

    it("holds AA large text to 3", () => {
        const options = {
            background: white,
            level: "AA",
            usage: "large-text",
        } as const;
        expect(meetsWcagContrast({ ...options, foreground: "#949494" })).toBe(
            true,
        );
        expect(meetsWcagContrast({ ...options, foreground: "#959595" })).toBe(
            false,
        );
    });

    it("holds AAA large text to 4.5", () => {
        const options = {
            background: white,
            level: "AAA",
            usage: "large-text",
        } as const;
        expect(meetsWcagContrast({ ...options, foreground: "#767676" })).toBe(
            true,
        );
        expect(meetsWcagContrast({ ...options, foreground: "#777777" })).toBe(
            false,
        );
    });

    it("holds non-text to 3 at both levels", () => {
        for (const level of ["AA", "AAA"] as const) {
            const options = {
                background: white,
                level,
                usage: "non-text",
            } as const;
            expect(
                meetsWcagContrast({ ...options, foreground: "#949494" }),
            ).toBe(true);
            expect(
                meetsWcagContrast({ ...options, foreground: "#959595" }),
            ).toBe(false);
        }
    });

    it("blends a see-through foreground over the background", () => {
        expect(
            meetsWcagContrast({
                foreground: "rgba(0, 0, 0, 0.1)",
                background: white,
            }),
        ).toBe(false);
        expect(
            meetsWcagContrast({
                foreground: "rgba(0, 0, 0, 0.9)",
                background: white,
            }),
        ).toBe(true);
    });

    it("gives undefined for a see-through background", () => {
        expect(
            meetsWcagContrast({
                foreground: "black",
                background: "rgba(255, 255, 255, 0.5)",
            }),
        ).toBeUndefined();
    });

    it("gives undefined for a string that is not a color", () => {
        expect(
            meetsWcagContrast({ foreground: "nope", background: white }),
        ).toBeUndefined();
        expect(
            meetsWcagContrast({ foreground: "black", background: "nope" }),
        ).toBeUndefined();
    });

    it("takes colors as objects", () => {
        expect(
            meetsWcagContrast({
                foreground: { red: 0, green: 0, blue: 0 },
                background: { red: 255, green: 255, blue: 255, alpha: 1 },
            }),
        ).toBe(true);
    });

    it("does not change the argument", () => {
        const options = Object.freeze({
            foreground: Object.freeze({ red: 0, green: 0, blue: 0, alpha: 1 }),
            background: Object.freeze({
                red: 255,
                green: 255,
                blue: 255,
                alpha: 1,
            }),
            level: "AAA",
            usage: "large-text",
        } as const);

        expect(meetsWcagContrast(options)).toBe(true);
        expect(options.foreground).toEqual({
            red: 0,
            green: 0,
            blue: 0,
            alpha: 1,
        });
    });
});
