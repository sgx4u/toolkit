export type CreateWindowsArgumentsType<Item> = {
    /** Items the windows are copied from. */
    array: readonly Item[];
    /** Items in a full window, a positive integer. */
    size: number;
    /**
     * Distance between window starts, a positive integer. A `step` above `size`
     * leaves gaps between the windows.
     *
     * @defaultValue `1`
     */
    step?: number;
    /**
     * Whether a window shorter than `size` at the end of the array is kept.
     *
     * @defaultValue `false`
     */
    partial?: boolean;
};
