import type { EqualsType } from "../types/equals.type.js";

/** Where {@link toggleItem} inserts an item that is not yet present. */
export type TogglePlacementType = "start" | "end";

export type ToggleItemArgumentsType<Item> = {
    /** Items to toggle `item` in. It is not mutated. */
    array: readonly Item[];
    /** Item to remove, or to insert when it is absent. */
    item: Item;
    /**
     * Compares an array item (`left`) with `item` (`right`).
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
    /**
     * Where to insert `item` when no equal item exists.
     *
     * @defaultValue `"end"`
     */
    placement?: TogglePlacementType;
};
