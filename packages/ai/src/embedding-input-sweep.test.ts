import { describe, expect, it } from "vitest";
import * as embeddingTopic from "./topics/embedding.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward numbers its types allow. A call may only return, resolve, or say
 * with a `RangeError` of the package which argument it cannot use. Every
 * argument is frozen, so a mutation fails too. What a `create` function
 * returns is used once.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const items = [
    [1, 0],
    [0, 1],
];
const getVector = (vector: number[]) => vector;
const pair = { first: [1, 2], second: [3, 4] };
const embed = async (texts: string[]) => texts.map(() => [1]);

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    clusterVectors: {
        items,
        getVector,
        count: 2,
        seed: 1,
        maximumIterations: 3,
    },
    combineScores: {
        lists: [[{ score: 1 }]],
        by: (entry: unknown) => entry,
    },
    createEmbeddingCache: {
        embed,
        model: "m",
        dimensions: 1,
        maximumEntries: 2,
    },
    createVectorIndex: undefined,
    decodeVector: "AACAPw==",
    deduplicateBySimilarity: { items, getVector, minimumScore: 0.9 },
    dequantizeVector: { values: [1, 2], scale: 1 },
    embedInBatches: {
        texts: ["a", "b"],
        embed,
        maxItems: 2,
        maxTokens: 100,
        concurrency: 2,
        maximumAttempts: 1,
    },
    encodeVector: [1, 2],
    findNearestVectors: {
        items,
        getVector,
        query: [1, 0],
        count: 1,
        minimumScore: 0,
    },
    getDotProduct: pair,
    getEuclideanDistance: pair,
    getHammingSimilarity: { first: [1], second: [2], dimensions: 8 },
    getMeanVector: { vectors: items },
    groupBySimilarity: {
        items,
        getVector,
        minimumScore: 0.9,
        minimumSize: 2,
    },
    normalizeVector: [3, 4],
    quantizeVector: [1, -1],
    toBinaryVector: [1, -1],
    truncateDimensions: { vector: [3, 4], dimensions: 1 },
};

/** Uses what a `create` function returned. */
const uses: Record<string, (created: never) => unknown> = {
    createEmbeddingCache: (cached: (texts: string[]) => unknown) =>
        cached(["a"]),
    createVectorIndex: (
        index: ReturnType<typeof embeddingTopic.createVectorIndex>,
    ) => {
        index.add({ id: "a", vector: [1, 0] });
        for (const count of awkwardNumbers) {
            expect(() => {
                try {
                    index.search({ query: [1, 0], count });
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                }
            }).not.toThrow();
        }
        index.fromJson(index.toJson());
    },
};

const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.entries(embeddingTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        async (name) => {
            const call = (
                embeddingTopic as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                try {
                    const result = await call(argument);
                    if (name in uses) await uses[name]!(result as never);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toMatch(
                        /^\w+: [\w ]+ must /,
                    );
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all frozen. */
function listArguments(ordinary: unknown): unknown[] {
    if (Array.isArray(ordinary)) {
        return [
            Object.freeze(ordinary),
            ...awkwardNumbers.map((value) => Object.freeze([value, value])),
            [],
        ];
    }
    if (typeof ordinary !== "object" || ordinary === null) return [ordinary];

    const variants: object[] = [ordinary];
    if ("items" in ordinary) {
        variants.push({ ...ordinary, items: [[0, 0], ...items] });
        for (const count of awkwardNumbers) {
            variants.push({ ...ordinary, items: [[0, 0]], count });
        }
    }
    for (const [field, value] of Object.entries(ordinary)) {
        if (typeof value !== "number") continue;
        for (const awkward of awkwardNumbers) {
            variants.push({ ...ordinary, [field]: awkward });
        }
    }

    return variants.map((variant) => Object.freeze(variant));
}
