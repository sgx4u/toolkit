import { describe, expect, it } from "vitest";
import * as numberTopic from "./topics/number.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may return, or throw the
 * function's own `RangeError`. Every argument is frozen, so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    addPrecise: { first: 0.1, second: 0.2 },
    allocateByWeights: { total: 10, weights: [1, 2, 3] },
    applyPercentage: { value: 100, percent: 10 },
    areAlmostEqual: { first: 1, second: 1, tolerance: 0.1 },
    clamp: { value: 1, lower: 0, upper: 2 },
    damp: { current: 0, target: 1, smoothing: 1, deltaTime: 1 },
    decreaseByPercentage: { value: 100, percent: 10 },
    dividePrecise: { first: 1, second: 3 },
    evaluateExpression: {
        expression: "1 + x",
        variables: { x: 1 },
    },
    extractNumbers: "5 kg",
    formatBytes: { bytes: 1000, maximumFractionDigits: 2 },
    fromBase: { text: "ff", base: 16 },
    fromRomanNumeral: "IV",
    getCurrencySymbol: { currency: "EUR", locale: "de" },
    getGreatestCommonDivisor: [4, 6],
    getLeastCommonMultiple: [4, 6],
    getLocaleNumberSymbols: "en",
    getNextPowerOfTwo: 5,
    getNiceTicks: { start: 0, end: 10, count: 5 },
    getPercentage: { part: 1, whole: 4 },
    getPercentageChange: { from: 1, to: 2 },
    increaseByPercentage: { value: 100, percent: 10 },
    interpolateAlongValues: { values: [0, 1, 2], amount: 0.5 },
    interpolateAngle: { start: 0, end: 1, amount: 0.5 },
    interpolateInverse: { start: 0, end: 1, value: 0.5 },
    interpolateLinear: { start: 0, end: 1, amount: 0.5 },
    interpolateSmootherstep: { start: 0, end: 1, amount: 0.5 },
    interpolateSmoothstep: { start: 0, end: 1, amount: 0.5 },
    isEven: 2,
    isInRange: { value: 1, lower: 0, upper: 2 },
    isMultipleOf: { value: 4, divisor: 2 },
    isOdd: 3,
    isPowerOfTwo: 4,
    isPrime: 7,
    mergeRanges: { ranges: [{ start: 1, end: 2 }], maximumGap: 1 },
    multiplyPrecise: { first: 2, second: 3 },
    parseBytes: "1 kB",
    parseCompactNumber: "1.2K",
    parseCurrency: "$1",
    parseLocaleNumber: { text: "1.5", locale: "en" },
    parseNumber: "1.5",
    parseNumberRanges: "1-3",
    parsePercent: "5%",
    remapRange: { value: 1, fromStart: 0, fromEnd: 2, toStart: 0, toEnd: 4 },
    roundNumber: { value: 1.25, precision: 1, mode: "halfEven" },
    roundToIncrement: { value: 7, increment: 5 },
    subtractPrecise: { first: 0.3, second: 0.1 },
    toDegrees: 1,
    toFraction: { value: 0.5, maximumDenominator: 10 },
    toRadians: 1,
    toRomanNumeral: 1,
    wrapNumber: { value: 7, lower: 0, upper: 5 },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
const awkwardLocale = "en_US";

const functionNames = Object.entries(numberTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        (name) => {
            const call = (
                numberTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                let thrown: unknown;
                try {
                    call(argument);
                } catch (error) {
                    thrown = error;
                }

                if (thrown === undefined) continue;
                expect(thrown).toBeInstanceOf(RangeError);
                expect((thrown as RangeError).message).toMatch(
                    new RegExp(`^${name}: `),
                );
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary, "")];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
        variants.push({ ...ordinary, locale: awkwardLocale });
    }
    if (typeof ordinary === "string") {
        variants.push(...awkwardTexts);
    }
    if (typeof ordinary === "number") {
        variants.push(...awkwardNumbers);
    }
    if (Array.isArray(ordinary)) {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "locale") return [awkwardLocale, "", "en_US"];
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
