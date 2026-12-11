import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { getContrastRatio } from "./get-contrast-ratio/get-contrast-ratio.js";
import { getNearestPassingColor } from "./get-nearest-passing-color/get-nearest-passing-color.js";
import { getRelativeLuminance } from "./get-relative-luminance/get-relative-luminance.js";
import { getWcagContrastLevel } from "./get-wcag-contrast-level/get-wcag-contrast-level.js";
import { meetsWcagContrast } from "./meets-wcag-contrast/meets-wcag-contrast.js";

const optionsFunctions: ReadonlyArray<{
    name: string;
    fn: (input: never) => unknown;
}> = [
    { name: "getContrastRatio", fn: getContrastRatio },
    { name: "getNearestPassingColor", fn: getNearestPassingColor },
    { name: "getWcagContrastLevel", fn: getWcagContrastLevel },
    { name: "meetsWcagContrast", fn: meetsWcagContrast },
];

describe("options-object array rejection", () => {
    it("throws TypeError when options is an array of any length", () => {
        fc.assert(
            fc.property(fc.array(fc.anything(), { maxLength: 8 }), (value) => {
                for (const { name, fn } of optionsFunctions) {
                    expect(() => fn(value as never)).toThrow(
                        new TypeError(
                            `${name}: expected "options" to be an object, but received an array of length ${String(value.length)}.`,
                        ),
                    );
                }
            }),
        );
    });

    it("throws TypeError when getRelativeLuminance receives an array", () => {
        fc.assert(
            fc.property(fc.array(fc.anything(), { maxLength: 8 }), (value) => {
                expect(() => getRelativeLuminance(value as never)).toThrow(
                    new TypeError(
                        `getRelativeLuminance: expected "color" to be a string or an RGB color, but received an array of length ${String(value.length)}.`,
                    ),
                );
            }),
        );
    });
});

describe("wrong color type", () => {
    it.each(optionsFunctions)(
        "names $name, the function the caller used, in the message",
        ({ name, fn }) => {
            expect(() =>
                fn({ foreground: 1, background: "white" } as never),
            ).toThrow(
                new TypeError(
                    `${name}: expected "foreground" to be a string or an RGB color, but received 1.`,
                ),
            );
            expect(() =>
                fn({
                    foreground: "black",
                    background: { red: 1, green: 2 },
                } as never),
            ).toThrow(
                new TypeError(
                    `${name}: expected "background.red", "background.green", and "background.blue" to be numbers, but received an object.`,
                ),
            );
            expect(() =>
                fn({
                    foreground: { red: 1, green: 2, blue: 3, alpha: "1" },
                    background: "white",
                } as never),
            ).toThrow(
                new TypeError(
                    `${name}: expected "foreground.alpha" to be a number, but received "1".`,
                ),
            );
        },
    );
});
