import { createCache, raceWithSignal } from "@sgx4u/async";
import { assertCount, assertPositiveInteger } from "../utils/assert.util.js";
import { assertOneLength, assertVectorCount } from "../utils/embed.util.js";
import type {
    CachedEmbedType,
    CachedVectorType,
    CreateEmbeddingCacheArgumentsType,
    EmbeddingStoreType,
} from "./create-embedding-cache.type.js";

/**
 * Wraps your `embed` function so that a text embedded before is read from a
 * store, not embedded again.
 *
 * The result takes the same texts and gives one vector for each, in order. Only
 * the texts the store does not hold are sent to `embed`, each once, and their
 * vectors are kept. Two calls that run at the same time may both embed a text.
 * A key is the JSON of the model, the dimensions and the text, so a store of
 * yours holds the texts in its keys unless it hashes them. Every returned
 * vector is a copy. It can be passed to `embedInBatches` as `embed`. An abort
 * also ends the wait for the store, but a read or a write already started is
 * not stopped.
 *
 * @returns The wrapped function.
 * @throws {@link RangeError} When `maximumEntries` is not a positive integer or `Infinity`, or `dimensions` is not a positive integer.
 * @throws {@link RangeError} As a rejection of the wrapped function, when `embed` does not return one vector for each text, or the vectors have different lengths or not `dimensions`.
 * @throws As a rejection of the wrapped function, the error of `embed` or of the store, or the reason of `signal`.
 * @example
 * const embed = createEmbeddingCache({
 *     embed: async (texts) => texts.map((text) => [text.length]),
 *     model: "my-model",
 * });
 * await embed(["a", "bb", "a"]) // [[1], [2], [1]]
 * @see {@link embedInBatches} Embeds many texts in batches.
 */
export function createEmbeddingCache<Vector extends CachedVectorType>({
    embed,
    model,
    dimensions,
    store,
    maximumEntries = 10_000,
}: CreateEmbeddingCacheArgumentsType<Vector>): CachedEmbedType<Vector> {
    assertSettings(maximumEntries, dimensions);
    const kept = store ?? createMemoryStore<Vector>(maximumEntries);

    return async (texts, { signal = new AbortController().signal } = {}) => {
        signal.throwIfAborted();
        const keys = texts.map((text) =>
            JSON.stringify([model, dimensions ?? null, text]),
        );
        const textsByKey = new Map(keys.map((key, at) => [key, texts[at]!]));

        const entries = Array.from(textsByKey);
        const stored = await raceWithSignal({
            promise: Promise.all(entries.map(async ([key]) => kept.get(key))),
            signal,
        });
        const vectors = new Map<string, Vector>();
        const missing = entries.filter(([key], at) => {
            const vector = stored[at];
            if (vector != null) vectors.set(key, vector);

            return vector == null;
        });

        if (missing.length > 0) {
            const asked = missing.map(([, text]) => text);
            const made = await raceWithSignal({
                promise: embed(asked.slice(), { signal }),
                signal,
            });
            assertVectorCount("createEmbeddingCache", made, asked);
            assertOneLength("createEmbeddingCache", made, dimensions);
            const writes = missing.map(async ([key], at) => {
                vectors.set(key, made[at]!);
                await kept.set(key, made[at]!.slice() as Vector);
            });
            await raceWithSignal({ promise: Promise.all(writes), signal });
        }

        const found = keys.map((key) => vectors.get(key)!);
        assertOneLength("createEmbeddingCache", found, dimensions);

        return found.map((vector) => vector.slice() as Vector);
    };
}

/**
 * Checks the two numbers of the settings.
 *
 * @throws {@link RangeError} When one is not a count.
 */
function assertSettings(
    maximumEntries: number,
    dimensions: number | undefined,
): void {
    assertCount({
        functionName: "createEmbeddingCache",
        name: "maximumEntries",
        value: maximumEntries,
    });
    if (dimensions === undefined) return;
    assertPositiveInteger({
        functionName: "createEmbeddingCache",
        name: "dimensions",
        value: dimensions,
    });
}

/** A store in memory that drops the entry used longest ago when it is full. */
function createMemoryStore<Vector extends CachedVectorType>(
    maximumEntries: number,
): EmbeddingStoreType<Vector> {
    const cache = createCache<string, Vector>({ maximumSize: maximumEntries });

    return {
        get: (key) => cache.get(key),
        set: (key, value) => cache.set({ key, value }),
    };
}
