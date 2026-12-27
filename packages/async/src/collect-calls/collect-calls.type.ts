export type CollectCallsArgumentsType<Item, Result> = {
    /**
     * Handles the items collected since the last run, in their order. It is
     * called with no `this`.
     */
    run: (this: void, items: Item[]) => Result;
    /**
     * How many milliseconds to collect, from the first item of a group. 0 or
     * more.
     */
    wait: number;
    /**
     * The most items of one run. A full group runs at once. A positive integer
     * or `Infinity`.
     *
     * @defaultValue no limit
     */
    maximumSize?: number;
};

/** A function that collects the items of many calls for one run. */
export type CollectorType<Item, Result> = {
    /** Adds one item to the group. */
    (item: Item): void;
    /** How many items wait. */
    readonly size: number;
    /** Drops the items that wait. */
    cancel: () => void;
    /**
     * Runs the items that wait at once, and gives what `run` returns, or
     * `undefined` when nothing waits.
     */
    flush: () => Result | undefined;
};
