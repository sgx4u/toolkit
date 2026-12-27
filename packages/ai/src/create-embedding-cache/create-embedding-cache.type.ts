import type { EmbedType } from "../types/embed.type.js";

/** A vector the cache keeps. */
export type CachedVectorType = number[] | Float32Array;

/**
 * Where vectors are kept. A `Map` fits, and so does an object over a database
 * or Redis. A key holds the model, the dimensions and the text.
 */
export type EmbeddingStoreType<Vector extends CachedVectorType> = {
    /** The vector of a key, or `undefined` or `null` when there is none. */
    get: (
        key: string,
    ) => Vector | null | undefined | Promise<Vector | null | undefined>;
    /** Keeps a vector under a key. A promise it returns is awaited. */
    set: (key: string, vector: Vector) => unknown;
};

/** Arguments for {@link createEmbeddingCache}. */
export type CreateEmbeddingCacheArgumentsType<Vector extends CachedVectorType> =
    {
        /** Called with the texts that are not in the store. */
        embed: EmbedType<Vector>;
        /**
         * The name of the model `embed` calls. It is part of each key, so
         * vectors of two models are never mixed.
         */
        model: string;
        /**
         * The length of the vectors `embed` is set to return, a positive
         * integer. It is part of each key.
         *
         * @defaultValue the model's own length
         */
        dimensions?: number;
        /**
         * Where vectors are kept.
         *
         * @defaultValue a store in memory, empty after a restart
         */
        store?: EmbeddingStoreType<Vector>;
        /**
         * The most vectors the store in memory holds; the one used longest ago
         * goes first. A positive integer or `Infinity`. A `store` of yours sets
         * its own limit.
         *
         * @defaultValue 10000
         */
        maximumEntries?: number;
    };

/** An `embed` function that answers from a store when it can. */
export type CachedEmbedType<Vector extends CachedVectorType> = (
    texts: readonly string[],
    context?: { signal?: AbortSignal },
) => Promise<Vector[]>;
