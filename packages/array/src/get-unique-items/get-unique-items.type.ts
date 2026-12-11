import type { EqualsType } from "../types/equals.type.js";

/** Which occurrence of a repeated item to keep. */
export type UniqueKeepType = "first" | "last";

/** A bare array is also accepted and means `{ array, keep: "first" }`. */
export type GetUniqueItemsArgumentsType<Item> = {
    /** Items to scan from left to right. */
    array: readonly Item[];
    /**
     * Equality for two items.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
    /**
     * Which occurrence to keep. `"last"` keeps the later item and the order of those later items.
     * @defaultValue "first"
     */
    keep?: UniqueKeepType;
};
