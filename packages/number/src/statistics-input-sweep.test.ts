import { describe, expect, it } from "vitest";
import * as statisticsTopic from "./topics/statistics.topic.js";

/**
 * The limit sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may return, or throw the
 * package's own `RangeError` (`<functionName>: ...`). Anything else fails: an
 * engine error, a changed input, or a call that does not finish in time.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    binItems: { array: [1, 2, 3, 4, 5], binCount: 2 },
    downsampleSeries: {
        array: [
            { x: 1, y: 2 },
            { x: 2, y: 3 },
            { x: 3, y: 5 },
        ],
        x: "x",
        y: "y",
        count: 2,
    },
    findOutliers: { array: [1, 2, 3, 4, 100], threshold: 1.5 },
    getCorrelation: {
        array: [
            { x: 1, y: 2 },
            { x: 2, y: 3 },
            { x: 3, y: 5 },
        ],
        x: "x",
        y: "y",
    },
    getGeometricMean: { array: [1, 2, 4] },
    getHarmonicMean: { array: [1, 2, 4] },
    getLinearRegression: {
        array: [
            { x: 1, y: 2 },
            { x: 2, y: 3 },
            { x: 3, y: 5 },
        ],
        x: "x",
        y: "y",
    },
    getMean: { array: [1, 2, 3] },
    getMedian: { array: [3, 1, 2] },
    getMode: { array: ["a", "b", "a"] },
    getPercentile: { array: [1, 2, 3, 4], percentile: 50 },
    getPercentileRank: { array: [1, 2, 3, 4], value: 2 },
    getProduct: { array: [2, 3] },
    getProportionInterval: { successes: 8, total: 10, confidence: 0.95 },
    getQuartiles: { array: [1, 2, 3, 4] },
    getRunningTotals: { array: [1, 2, 3] },
    getStandardDeviation: { array: [1, 2, 3] },
    getSum: { array: [1, 2, 3] },
    getVariance: { array: [1, 2, 3] },
    getWeightedMean: { array: [1, 2, 3], weight: (item: number) => item },
    getZScore: { array: [1, 2, 3], value: 2 },
    normalizeValues: { array: [1, 2, 3] },
};

/**
 * Counts, sizes and indexes a caller passes by mistake: zero, a negative, a
 * fraction below and above the length of the sample arrays, one past the size
 * limit, and `NaN`.
 */
const awkwardNumbers = [0, -1, 1.5, 10.5, 1_000_001, Number.NaN];

/** Further ordinary arguments, for fields the one above leaves out. */
const otherArguments: Record<string, unknown[]> = {
    binItems: [{ array: [1, 2, 3, 4, 5], binWidth: 2, start: 0, end: 6 }],
};

const functionNames = Object.entries(statisticsTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("limit sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        async (name) => {
            const call = (
                statisticsTopic as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            const ordinary = [
                ordinaryArguments[name],
                ...(otherArguments[name] ?? []),
            ];
            for (const argument of ordinary.flatMap(listArguments)) {
                let thrown: unknown;
                try {
                    await call(argument);
                } catch (error) {
                    thrown = error;
                }

                if (thrown === undefined) continue;
                expect(thrown, describeCall(name, argument)).toBeInstanceOf(
                    RangeError,
                );
                expect(
                    (thrown as RangeError).message,
                    describeCall(name, argument),
                ).toMatch(new RegExp(`^${name}: `));
            }
        },
    );
});

/**
 * Lists the ordinary argument and its awkward forms: each array emptied, each
 * list of arrays with empty arrays, and each number replaced by every awkward
 * number. Every value is frozen, so a function that changes its input throws
 * a `TypeError` and fails the sweep.
 */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (isPlainObject(ordinary)) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }

    return variants.map(freezeDeep);
}

/** The awkward forms of one value: none for a value that is not an array or a number. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "number") return awkwardNumbers;
    if (!Array.isArray(value)) return [];

    return value.length > 0 && value.every(Array.isArray)
        ? [[], value.map(() => [])]
        : [[]];
}

/** Freezes arrays and plain objects all the way down, and leaves functions and class instances alone. */
function freezeDeep<Value>(value: Value): Value {
    if (Array.isArray(value) || isPlainObject(value)) {
        for (const inner of Object.values(value)) freezeDeep(inner);
        Object.freeze(value);
    }

    return value;
}

/** Whether a value is an object literal, not an array, a function or a class instance. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        Object.getPrototypeOf(value) === Object.prototype
    );
}

/** Names the call in a failure message, so the failing input is readable. */
function describeCall(name: string, argument: unknown): string {
    return `${name}(${JSON.stringify(argument, (_key, value: unknown) =>
        typeof value === "function" ? "<function>" : value,
    )})`;
}
