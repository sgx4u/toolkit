import type { EqualsType } from "../types/equals.type.js";
import type { PredicateType } from "../types/iteratee.type.js";

/** Set `predicate`, `values`, or both. */
export type RemoveItemsArgumentsType<Item> = {
    /** Items to remove from. It is not mutated. */
    array: readonly Item[];
    /**
     * Compares an array item (`left`) with a value (`right`).
     *
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<Item>;
} & (
    | {
          /**
           * Removes an item when it returns true. It receives the item, its
           * index and the array.
           */
          predicate: PredicateType<Item>;
          /** Items equal to one of these are removed. */
          values?: readonly Item[];
      }
    | {
          /**
           * Removes an item when it returns true. It receives the item, its
           * index and the array.
           */
          predicate?: PredicateType<Item>;
          /** Items equal to one of these are removed. */
          values: readonly Item[];
      }
);
