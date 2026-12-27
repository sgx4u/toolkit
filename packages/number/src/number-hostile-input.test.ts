import { describe, expect, it } from "vitest";
import * as numberTopic from "./topics/number.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    "1".repeat(hostileLength),
    "1,".repeat(hostileLength / 2),
    "11,".repeat(Math.floor(hostileLength / 3)),
    "$1 lakh ".repeat(hostileLength / 8),
    "$1 M-".repeat(hostileLength / 5),
    `1${" ".repeat(hostileLength)}a`,
];

/** A list of `hostileLength` safe integers. */
const longList = Array.from({ length: hostileLength }, (_, index) => index + 2);

/** Ranges that overlap one another, from the last start to the first. */
const longRanges = longList.map((value) => ({
    start: hostileLength - value,
    end: hostileLength,
}));

const huge = Number.MAX_SAFE_INTEGER;
const largestSafePrime = 9_007_199_254_740_881;
const pair = { first: Number.MAX_VALUE, second: Number.MIN_VALUE };
const percentage = { value: Number.MAX_VALUE, percent: Number.MIN_VALUE };
const span = { start: -Number.MAX_VALUE, end: Number.MAX_VALUE };
const bounds = { value: huge, lower: -Number.MIN_VALUE, upper: 1 };

/**
 * The hostile arguments of each export: long text for those that read it, long
 * lists for those that take them, and extreme numbers for the rest.
 */
const hostileArguments: Record<string, unknown[]> = {
    addPrecise: [pair],
    allocateByWeights: [
        { total: huge, weights: longList },
        { total: 100, weights: longList.map(() => 0.1) },
    ],
    applyPercentage: [percentage],
    areAlmostEqual: [{ ...pair, tolerance: 0 }],
    clamp: [bounds],
    damp: [{ current: 0, target: huge, smoothing: huge, deltaTime: huge }],
    decreaseByPercentage: [percentage],
    dividePrecise: [pair, { first: 1, second: 3 }],
    evaluateExpression: hostileTexts.map((text) => ({ expression: text })),
    extractNumbers: hostileTexts,
    formatBytes: [
        Number.MAX_VALUE,
        ...hostileTexts.map((text) => ({ bytes: 1, locale: text })),
    ],
    fromBase: hostileTexts.map((text) => ({ text, base: 36 })),
    fromRomanNumeral: hostileTexts,
    getCurrencySymbol: hostileTexts.map((text) => ({
        currency: text,
        locale: text,
    })),
    getGreatestCommonDivisor: [longList.map(() => huge)],
    getLeastCommonMultiple: [longList.map(() => huge)],
    getLocaleNumberSymbols: hostileTexts,
    getNextPowerOfTwo: [huge],
    getNiceTicks: [{ ...span, count: 1000 }],
    getPercentage: [{ part: Number.MAX_VALUE, whole: Number.MIN_VALUE }],
    getPercentageChange: [{ from: Number.MIN_VALUE, to: Number.MAX_VALUE }],
    increaseByPercentage: [percentage],
    interpolateAlongValues: [{ values: longList, amount: 0.999 }],
    interpolateAngle: [{ ...span, amount: 0.5 }],
    interpolateInverse: [{ ...span, value: 1 }],
    interpolateLinear: [{ ...span, amount: 0.5 }],
    interpolateSmootherstep: [{ ...span, amount: 0.5 }],
    interpolateSmoothstep: [{ ...span, amount: 0.5 }],
    isEven: [huge],
    isInRange: [bounds],
    isMultipleOf: [{ value: Number.MAX_VALUE, divisor: Number.MIN_VALUE }],
    isOdd: [huge],
    isPowerOfTwo: [huge],
    isPrime: [largestSafePrime],
    mergeRanges: [longRanges],
    multiplyPrecise: [pair],
    parseBytes: hostileTexts,
    parseCompactNumber: hostileTexts,
    parseCurrency: hostileTexts,
    parseLocaleNumber: hostileTexts.map((text) => ({ text, locale: "en" })),
    parseNumber: hostileTexts,
    parseNumberRanges: hostileTexts,
    parsePercent: hostileTexts,
    remapRange: [
        { value: huge, fromStart: 0, fromEnd: 1, toStart: 0, toEnd: huge },
    ],
    roundNumber: [{ value: Number.MAX_VALUE, precision: huge }],
    roundToIncrement: [
        { value: Number.MAX_VALUE, increment: Number.MIN_VALUE },
    ],
    subtractPrecise: [pair],
    toDegrees: [Number.MAX_VALUE],
    toFraction: [{ value: Math.PI, maximumDenominator: huge }],
    toRadians: [Number.MAX_VALUE],
    toRomanNumeral: [huge],
    wrapNumber: [bounds],
};

const functionNames = Object.entries(numberTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it("has hostile arguments for every export", () => {
        expect(Object.keys(hostileArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s finishes a hostile input in time", (name) => {
        const call = (
            numberTopic as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;

        for (const argument of hostileArguments[name]!) {
            const started = performance.now();
            expect(() => call(argument)).not.toThrow();
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        }
    });
});
