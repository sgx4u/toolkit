import {
    assertOptionsContract,
    type OptionsContractEntryType,
} from "@sgx4u/vitest-config";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getContrastRatio } from "./get-contrast-ratio/get-contrast-ratio.js";
import { getNearestPassingColor } from "./get-nearest-passing-color/get-nearest-passing-color.js";
import { getRelativeLuminance } from "./get-relative-luminance/get-relative-luminance.js";
import { getWcagContrastLevel } from "./get-wcag-contrast-level/get-wcag-contrast-level.js";
import { meetsWcagContrast } from "./meets-wcag-contrast/meets-wcag-contrast.js";

const optionsFunctions: readonly OptionsContractEntryType[] = [
    { name: "getContrastRatio", parameter: "options", call: getContrastRatio },
    {
        name: "getNearestPassingColor",
        parameter: "options",
        call: getNearestPassingColor,
    },
    {
        name: "getWcagContrastLevel",
        parameter: "options",
        call: getWcagContrastLevel,
    },
    {
        name: "meetsWcagContrast",
        parameter: "options",
        call: meetsWcagContrast,
    },
];

describe("options that are not an object", () => {
    it("are rejected by every function that takes options", async () => {
        await assertOptionsContract(optionsFunctions);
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
            { seed: 20_261_212 },
        );
    });
});

describe("wrong color type", () => {
    it.each(optionsFunctions)(
        "names $name, the function the caller used, in the message",
        ({ name, call }) => {
            expect(() =>
                call({ foreground: 1, background: "white" } as never),
            ).toThrow(
                new TypeError(
                    `${name}: expected "foreground" to be a string or an RGB color, but received 1.`,
                ),
            );
            expect(() =>
                call({
                    foreground: "black",
                    background: { red: 1, green: 2 },
                } as never),
            ).toThrow(
                new TypeError(
                    `${name}: expected "background.red", "background.green", and "background.blue" to be numbers, but received an object.`,
                ),
            );
            expect(() =>
                call({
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
