import type { SortTopologicallyArgumentsType } from "../sort-topologically/sort-topologically.type.js";

export type GetDependencyLevelsArgumentsType<Item> =
    SortTopologicallyArgumentsType<Item>;

/** Items grouped by when they can start, and the items that never can. */
export type DependencyLevelsType<Item> = {
    /**
     * The first level depends on nothing, and each later level depends only on
     * items of earlier levels. Each level keeps input order.
     */
    levels: Item[][];
    /**
     * Items that depend on themselves, directly or through others, and items
     * that wait for one of those, in input order. Empty when there is no
     * cycle.
     */
    blocked: Item[];
};
