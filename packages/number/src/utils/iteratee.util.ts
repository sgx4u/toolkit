import type { IterateeType } from "../types/iteratee.type.js";

/**
 * Turns an iteratee into a function. A property key reads that property; a
 * `null` or `undefined` item gives `undefined`.
 */
export function resolveIteratee<Item, Result>(
    by: IterateeType<Item, Result>,
): (item: Item, index: number, array: readonly Item[]) => Result {
    if (typeof by === "function") return by;

    return (item: Item): Result =>
        (item as Record<PropertyKey, Result> | null | undefined)?.[
            by
        ] as Result;
}
