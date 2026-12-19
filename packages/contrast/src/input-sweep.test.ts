import { describe, expect, it } from "vitest";
import * as contrastPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. No function of this package throws, so
 * every call must return. A thrown error fails the sweep, and so does a
 * changed input, because every argument is frozen.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const pair = { foreground: "#767676", background: "white" };

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    getContrastRatio: pair,
    getNearestPassingColor: { ...pair, level: "AAA", usage: "large-text" },
    getRelativeLuminance: "#767676",
    getWcagContrastLevel: { ...pair, usage: "non-text" },
    meetsWcagContrast: { ...pair, level: "AAA", usage: "large-text" },
    parseColor: "#767676",
};

/**
 * Colors a caller passes by mistake: text that is no color, a color cut
 * short, numbers far outside their range, a color outside sRGB, a fully
 * see-through color, and channels outside 0 to 255.
 */
const awkwardColors = [
    "",
    "   ",
    "notacolor",
    "#12",
    "rgb()",
    "rgb(1e400 0 0)",
    "hsl(1e308 1e308% 1e308%)",
    "oklab(0.5 1e308 -1e308)",
    "oklch(0.7 0.4 150)",
    "transparent",
    { red: 0, green: 0, blue: 0, alpha: 0 },
    { red: -20, green: 300, blue: 127.5 },
];

/** Exports that take a color only as text. */
const textOnlyFunctions = new Set(["parseColor"]);

/** Fields that hold a color. */
const colorFields = new Set(["foreground", "background"]);

const functionNames = Object.entries(contrastPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns for every argument", (name) => {
        const call = (
            contrastPackage as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;

        const variants = listArguments(ordinaryArguments[name]).filter(
            (argument) =>
                !textOnlyFunctions.has(name) || typeof argument === "string",
        );
        for (const argument of variants) {
            expect(
                () => call(argument),
                `${name}(${JSON.stringify(argument)})`,
            ).not.toThrow();
        }
    });
});

/**
 * Lists the ordinary argument and its awkward forms: a color replaced by
 * every awkward color, and each other field of an arguments object left out,
 * because its type is a fixed set of words. Every value is frozen, so a
 * function that changes its input throws a `TypeError` and fails the sweep.
 */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary];
    if (typeof ordinary === "string") {
        variants.push(...awkwardColors);
    } else {
        for (const field of Object.keys(ordinary as object)) {
            if (!colorFields.has(field)) {
                variants.push({ ...(ordinary as object), [field]: undefined });
                continue;
            }
            for (const color of awkwardColors) {
                variants.push({ ...(ordinary as object), [field]: color });
            }
        }
    }

    return variants.map((variant) => deepFreeze(variant));
}

/** Freezes a value and the color objects it holds. */
function deepFreeze(value: unknown): unknown {
    if (typeof value === "object" && value !== null) {
        Object.values(value).forEach(deepFreeze);
        Object.freeze(value);
    }

    return value;
}
