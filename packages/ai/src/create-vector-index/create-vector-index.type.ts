import type { VectorType } from "../types/vector.type.js";

/** One vector and the id it is kept under. */
export type VectorIndexEntryType = {
    /** The id. Adding an id again replaces its vector. */
    id: string;
    /** The vector, the same length as the others in the index. */
    vector: VectorType;
};

/** What a search of a vector index asks for. */
export type VectorIndexSearchArgumentsType = {
    /** The vector to search for. */
    query: VectorType;
    /**
     * The most matches to return. A positive integer or `Infinity`.
     *
     * @defaultValue every id that passes `filter` and `minimumScore`
     */
    count?: number;
    /**
     * The lowest cosine similarity a match may have. A score is compared as
     * computed, so one that is mathematically on a minimum below 1 can fall
     * just below it.
     *
     * @defaultValue no minimum
     */
    minimumScore?: number;
    /** Returns whether the vector of an id is searched. */
    filter?: (id: string) => boolean;
};

/** One match of a search. */
export type VectorMatchType = {
    /** The id of the vector. */
    id: string;
    /** Its cosine similarity with the query, from -1 through 1. */
    score: number;
};

/** An in-memory index of vectors. */
export type VectorIndexType = {
    /** Keeps a copy of a vector under an id. */
    add: (entry: VectorIndexEntryType) => void;
    /** Drops an id. Returns whether it was there. */
    remove: (id: string) => boolean;
    /** Returns the closest ids, best first. */
    search: (search: VectorIndexSearchArgumentsType) => VectorMatchType[];
    /** How many ids the index holds. */
    readonly size: number;
    /**
     * Writes the index as JSON text of about 5.4 characters for each number. A
     * string holds about 500 million characters, so an index of more than about
     * 60,000 vectors of 1536 numbers does not fit and throws; keep the vectors
     * of a larger one yourself.
     */
    toJson: () => string;
    /**
     * Replaces the contents with what `toJson` wrote. Returns `false`, and
     * changes nothing, for text it cannot read as an index.
     */
    fromJson: (text: string) => boolean;
};
