import type { EqualsType } from "../types/equals.type.js";

/** Which occurrence of a repeated item to keep. */
export type UniqueKeepType = "first" | "last";

export type GetUniqueItemsArgumentsType<Item> = {
    /** Items to scan from left to right. */
    array: readonly Item[];
    /**
     * Equality for two items. With a custom function, the scan compares every
     * kept item, so the cost grows with the square of the length.
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
    /**
     * Which occurrence to keep. `"last"` keeps the later item, at the position
     * of that later item.
     *
     * @defaultValue `"first"`
     */
    keep?: UniqueKeepType;
};
