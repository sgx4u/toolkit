/** A named aggregate of the numbers in a window. */
export type WindowAggregateNameType = "sum" | "mean" | "min" | "max";

export type GetWindowAggregatesArgumentsType<Item, Aggregate> = {
    /** Items the windows are copied from. */
    array: readonly Item[];
    /** Items in a full window, a positive integer. */
    size: number;
    /**
     * Distance between window starts, a positive integer.
     *
     * @defaultValue `1`
     */
    step?: number;
    /**
     * A named aggregate of the numbers in a window, or a function that receives
     * the items of a window and returns its value.
     */
    aggregate: Aggregate;
    /**
     * Whether a window shorter than `size` at the end is kept.
     *
     * @defaultValue `false`
     */
    partial?: boolean;
};

/** One window and the value computed from its items. */
export type WindowAggregateType<Item, Result> = {
    /** Index of the first item of the window. */
    start: number;
    /** Index one past the last item of the window. */
    end: number;
    /** The items of the window, as a new array. */
    items: Item[];
    /** The value computed from the items. */
    value: Result;
};
