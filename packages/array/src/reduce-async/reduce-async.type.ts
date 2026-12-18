export type ReduceAsyncArgumentsType<Item, Result> = {
    /** Items to reduce, left to right. */
    array: readonly Item[];
    /**
     * Combines the accumulator with one item. It may return a promise. Each
     * step waits for the one before it.
     */
    reducer: (
        accumulator: Result,
        item: Item,
        index: number,
        array: readonly Item[],
    ) => Result | Promise<Result>;
    /** The accumulator for the first item, and the result for an empty array. */
    initialValue: Result;
    /**
     * An abort rejects the call with `signal.reason` at once, even while a step
     * is pending, and starts no further step. A running step is not cancelled.
     *
     * @defaultValue No signal.
     */
    signal?: AbortSignal;
};
