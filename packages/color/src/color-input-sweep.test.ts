import { describe, expect, it } from "vitest";
import * as colorTopic from "./topics/color.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow, empty and uneven lists among them. No
 * function of this package throws, so every call must return. A thrown error
 * fails the sweep, and so does a changed input, because every argument is
 * frozen.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const pair = { foreground: "#767676", background: "white" };

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    clampToGamut: "#767676",
    convertColor: { color: "#767676", space: "hsl" },
    createCategoricalPalette: {
        count: 3,
        lightness: 0.6,
        chroma: 0.1,
        hue: 20,
    },
    createColorFromValues: {
        space: "oklch",
        values: { lightness: 0.6, chroma: 0.1, hue: 20, alpha: 1 },
    },
    createColorScale: { stops: ["#767676", "white"], count: 3 },
    createShades: "#767676",
    darken: { color: "#767676", amount: 0.1 },
    desaturate: { color: "#767676", amount: 0.1 },
    getColorAtPosition: { stops: ["#767676", "white"], position: 0.5 },
    getColorName: "#767676",
    getDominantColors: { pixels: [118, 118, 118, 255], count: 3 },
    getHarmonyColors: { color: "#767676", harmony: "triadic" },
    isInGamut: "#767676",
    lighten: { color: "#767676", amount: 0.1 },
    mixColors: { colors: ["#767676", "white"], weights: [1, 2] },
    rotateHue: { color: "#767676", degrees: 90 },
    saturate: { color: "#767676", amount: 0.1 },
    setColorChannel: {
        color: "#767676",
        space: "oklch",
        channel: "chroma",
        value: 0.1,
    },
    blendColors: pair,
    findConfusableColors: {
        colors: ["#767676", "#111111", "#eeeeee"],
        threshold: 10,
        visions: ["normal", "protanopia"],
    },
    formatColor: { color: "#767676", format: "oklch" },
    getColorDifference: { first: "#767676", second: "white" },
    parseColor: "#767676",
    simulateColorBlindness: {
        color: "#767676",
        vision: "protanopia",
        severity: 0.5,
    },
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
const colorFields = new Set([
    "foreground",
    "background",
    "color",
    "first",
    "second",
]);

/** Fields that hold a list of colors. */
const colorListFields = new Set(["colors", "stops"]);

/** Optional fields the sweep leaves out, because they have a default. */
const optionalFields = new Set([
    "threshold",
    "visions",
    "severity",
    "weights",
    "lightness",
    "chroma",
    "hue",
]);

/**
 * Fields that hold a number, each given the awkward numbers its type allows.
 */
const numberFields = new Set([
    "amount",
    "chroma",
    "count",
    "degrees",
    "hue",
    "lightness",
    "position",
    "severity",
    "threshold",
    "value",
]);

const awkwardNumbers = [
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    -1,
    0,
    2.5,
    10_000,
    10_001,
    1e308,
];

/** Awkward lists of numbers or of colors, by the field that holds them. */
const awkwardLists: Record<string, unknown[]> = {
    colors: [[]],
    stops: [[], ["#111111"]],
    pixels: [[], [118, 118, 118], [118, 118, 118, 255, 1]],
    weights: [
        [],
        [1],
        [0, 0],
        [-1, 2],
        [Number.NaN, 1],
        [Number.POSITIVE_INFINITY, 1],
        [1e308, 1e308],
    ],
    positions: [
        [],
        [0.5],
        [0.9, 0.1],
        [Number.NaN, 1],
        [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY],
    ],
};

/** Optional list fields that an ordinary argument does not hold. */
const unlistedFields: Record<string, string[]> = {
    getColorAtPosition: ["positions"],
};

const functionNames = Object.entries(colorTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns for every argument", (name) => {
        const call = (
            colorTopic as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;

        const variants = listArguments(
            ordinaryArguments[name],
            unlistedFields[name],
        ).filter(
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
 * Lists the ordinary argument and its awkward forms: a color replaced by every
 * awkward color, a list of colors given every awkward color, each
 * number field given every awkward number, each list field given its awkward
 * lists, and each field that is not a color left out, because it has a default.
 * Every value is frozen, so a function that changes its input throws a
 * `TypeError` and fails the sweep.
 */
function listArguments(ordinary: unknown, unlisted: string[] = []): unknown[] {
    const variants: unknown[] = [ordinary];
    if (typeof ordinary === "string") {
        variants.push(...awkwardColors);
    } else {
        for (const field of [...Object.keys(ordinary as object), ...unlisted]) {
            if (field === "values") {
                variants.push(...listValueArguments(ordinary as object));
            }
            for (const list of awkwardLists[field] ?? []) {
                variants.push({ ...(ordinary as object), [field]: list });
            }
            if (numberFields.has(field)) {
                for (const value of awkwardNumbers) {
                    variants.push({ ...(ordinary as object), [field]: value });
                }
            }
            if (colorListFields.has(field)) {
                for (const color of awkwardColors) {
                    variants.push({
                        ...(ordinary as object),
                        [field]: ["#111111", color],
                    });
                }
                continue;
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

/** Lists the argument with each field of its `values` given every awkward number. */
function listValueArguments(ordinary: object): unknown[] {
    const { values } = ordinary as { values: object };

    return Object.keys(values).flatMap((channel) =>
        awkwardNumbers.map((value) => ({
            ...ordinary,
            values: { ...values, [channel]: value },
        })),
    );
}

/** Freezes a value and the color objects it holds. */
function deepFreeze(value: unknown): unknown {
    if (typeof value === "object" && value !== null) {
        Object.values(value).forEach(deepFreeze);
        Object.freeze(value);
    }

    return value;
}
