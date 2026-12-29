import { decodeVector } from "../decode-vector/decode-vector.js";
import { encodeVector } from "../encode-vector/encode-vector.js";
import { assertCount, assertMinimumScore } from "../utils/assert.util.js";
import { createBestList } from "../utils/best.util.js";
import {
    assertSameLength,
    getLength,
    getUnitSimilarity,
    toUnitVector,
} from "../utils/vector.util.js";
import type {
    VectorIndexSearchArgumentsType,
    VectorIndexType,
    VectorMatchType,
} from "./create-vector-index.type.js";

const formatVersion = 1;

/**
 * Creates an in-memory index of vectors that are added, removed and searched by
 * id.
 *
 * A vector is normalized once, when it is added, and kept as 32-bit floats: 4
 * bytes for each number. The first vector sets the length of all of them, until
 * the index is empty again. A search scores by cosine similarity and compares
 * every vector, so it is exact; ids with the same score keep the order they
 * were first added in. A zero vector scores `0`. The vector you pass is copied
 * and not mutated. `toJson` writes the ids and vectors, and `fromJson` reads
 * them back with the same order and scores.
 *
 * @returns An empty index.
 * @throws {@link RangeError} From `add` and `search`, when a vector has another length than those in the index or holds `NaN` or `Infinity`; from `search`, when `count` is not a positive integer or `Infinity` or `minimumScore` is `NaN`; from `toJson`, when the text is longer than a string can be.
 * @example
 * const index = createVectorIndex();
 * index.add({ id: "cat", vector: [1, 0] });
 * index.add({ id: "car", vector: [0, 1] });
 * index.search({ query: [1, 0], count: 1 }) // [{ id: "cat", score: 1 }]
 *
 * const copy = createVectorIndex();
 * copy.fromJson(index.toJson()) // true
 * copy.size // 2
 * @see {@link findNearestVectors} Searches a list once, without an index.
 */
export function createVectorIndex(): VectorIndexType {
    let vectors = new Map<string, Float32Array>();
    let dimensions = 0;

    return {
        add({ id, vector }) {
            const unit = toUnitVector("createVectorIndex", vector);
            const isAlone = vectors.size === 0 || isOnlyId(vectors, id);
            if (!isAlone) {
                assertSameLength("createVectorIndex", dimensions, unit.length);
            }

            dimensions = unit.length;
            vectors.set(id, Float32Array.from(unit));
        },
        remove: (id) => vectors.delete(id),
        search: (search) => searchVectors(vectors, dimensions, search),
        get size() {
            return vectors.size;
        },
        toJson: () => writeVectors(vectors),
        fromJson(text) {
            const read = readVectors(text);
            if (read === undefined) return false;
            vectors = read;
            dimensions = read.values().next().value?.length ?? 0;

            return true;
        },
    };
}

/** Whether the index holds this id and no other. */
function isOnlyId(vectors: Map<string, Float32Array>, id: string): boolean {
    return vectors.size === 1 && vectors.has(id);
}

/** Scores every vector against the query and keeps the best. */
function searchVectors(
    vectors: Map<string, Float32Array>,
    dimensions: number,
    {
        query,
        count = Number.POSITIVE_INFINITY,
        minimumScore = Number.NEGATIVE_INFINITY,
        filter,
    }: VectorIndexSearchArgumentsType,
): VectorMatchType[] {
    assertCount({
        functionName: "createVectorIndex",
        name: "count",
        value: count,
    });
    assertMinimumScore("createVectorIndex", minimumScore);
    const unit = toUnitVector("createVectorIndex", query);
    if (vectors.size > 0) {
        assertSameLength("createVectorIndex", dimensions, unit.length);
    }

    const best = createBestList(count);
    const ids: string[] = [];
    for (const [id, vector] of vectors) {
        if (filter !== undefined && !filter(id)) continue;
        const score = getUnitSimilarity(unit, vector);
        if (score >= minimumScore) best.offer(ids.push(id) - 1, score);
    }

    return best
        .take()
        .map(({ position, score }) => ({ id: ids[position]!, score }));
}

/** The text of the ids and vectors, in their order. */
function writeVectors(vectors: Map<string, Float32Array>): string {
    const items = Array.from(vectors, ([id, vector]) => [
        id,
        encodeVector(vector),
    ]);
    try {
        return JSON.stringify({ version: formatVersion, items });
    } catch {
        throw new RangeError(
            `createVectorIndex: index must fit in one string to be saved, received ${vectors.size} vectors`,
        );
    }
}

/** The vectors of a text `toJson` wrote, or `undefined` for another text. */
function readVectors(text: string): Map<string, Float32Array> | undefined {
    let data: unknown;
    try {
        data = JSON.parse(text);
    } catch {
        return undefined;
    }

    const { version, items } = (data ?? {}) as Record<string, unknown>;
    if (version !== formatVersion || !Array.isArray(items)) return undefined;

    const vectors = new Map<string, Float32Array>();
    let dimensions: number | undefined;
    for (const item of items as unknown[]) {
        if (!Array.isArray(item)) return undefined;
        const [id, encoded] = item as unknown[];
        if (typeof id !== "string" || typeof encoded !== "string") {
            return undefined;
        }

        const vector = decodeVector(encoded);
        if (vector === undefined || vectors.has(id)) return undefined;
        dimensions ??= vector.length;
        if (vector.length !== dimensions || !isStored(vector)) return undefined;
        vectors.set(id, vector);
    }

    return vectors;
}

/** Whether a vector is one the index keeps: of length 1, or all zeros. */
function isStored(vector: Float32Array): boolean {
    const length = getLength(vector);

    return length === 0 || Math.abs(length - 1) < 0.001;
}
