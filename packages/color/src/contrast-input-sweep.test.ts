import { describe, expect, it } from "vitest";
import * as contrastTopic from "./topics/contrast.topic.js";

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
    createContrastScale: {
        color: "#336699",
        background: "white",
        ratios: [3, 4.5, 7],
    },
    getContrastGrid: {
        foregrounds: ["#767676", "#111111"],
        backgrounds: ["white", "#eeeeee"],
        usage: "large-text",
    },
    getContrastRatio: pair,
    getGradientContrast: {
        foreground: "#767676",
        stops: ["white", "#eeeeee"],
    },
    getMostReadableColor: {
        background: "white",
        candidates: ["#111111", "#eeeeee"],
    },
    getNearestPassingColor: { ...pair, level: "AAA", usage: "large-text" },
    getRelativeLuminance: "#767676",
    getWcagContrastLevel: { ...pair, usage: "non-text" },
    meetsWcagContrast: { ...pair, level: "AAA", usage: "large-text" },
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

/** Fields that hold a color. */
const colorFields = new Set(["foreground", "background", "color"]);

/** Fields that hold a list of colors. */
const colorListFields = new Set([
    "candidates",
    "foregrounds",
    "backgrounds",
    "stops",
]);

/** Optional fields the sweep leaves out, because they have a default. */
const optionalFields = new Set(["level", "usage", "candidates"]);

/** Contrast ratios at and just outside the limits, and lists of them. */
const awkwardRatioLists = [
    [],
    [Number.NaN],
    [Number.POSITIVE_INFINITY],
    [-1, 0, 0.99, 1],
    [21, 21.0001],
];

const functionNames = Object.entries(contrastTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns for every argument", (name) => {
        const call = (
            contrastTopic as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;

        for (const argument of listArguments(ordinaryArguments[name])) {
            expect(
                () => call(argument),
                `${name}(${JSON.stringify(argument)})`,
            ).not.toThrow();
        }
    });
});

/**
 * Lists the ordinary argument and its awkward forms: a color replaced by
 * every awkward color, a list of colors left empty and given every awkward color, `ratios`
 * given every awkward list, and each optional field left out. Every value is
 * frozen, so a function that changes its input throws a `TypeError` and fails
 * the sweep.
 */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary];
    if (typeof ordinary === "string") {
        variants.push(...awkwardColors);
    } else {
        for (const field of Object.keys(ordinary as object)) {
            if (colorListFields.has(field)) {
                variants.push({ ...(ordinary as object), [field]: [] });
                for (const color of awkwardColors) {
                    variants.push({
                        ...(ordinary as object),
                        [field]: ["#111111", color],
                    });
                }
                if (field !== "candidates") continue;
            }
            if (field === "ratios") {
                for (const ratios of awkwardRatioLists) {
                    variants.push({ ...(ordinary as object), ratios });
                }
            }
            if (!colorFields.has(field)) {
                if (optionalFields.has(field)) {
                    variants.push({
                        ...(ordinary as object),
                        [field]: undefined,
                    });
                }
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
