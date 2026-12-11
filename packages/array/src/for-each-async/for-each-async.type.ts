export type ForEachAsyncArgumentsType<Item> = {
    /** The array is not mutated. */
    array: readonly Item[];
    /**
     * Visits one item. It may return a promise. The result is ignored.
     */
    visitor: (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => unknown | Promise<unknown>;
    /**
     * Maximum number of visits in flight.
     * @defaultValue Infinity
     */
    concurrency?: number;
    /**
     * An abort rejects with `signal.reason` at once, and no item starts
     * after it. Calls already in flight are not cancelled, and their results
     * are dropped.
     */
    signal?: AbortSignal;
    /**
     * When true, the first visitor failure rejects the promise.
     * @defaultValue true
     */
    stopOnError?: boolean;
};
