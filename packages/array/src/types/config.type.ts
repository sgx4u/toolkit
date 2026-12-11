import type { EqualsType } from "./equals.type.js";

/**
 * Defaults for one `createArray`, `createAsyncArray`, or
 * `createCombinatorics` instance.
 *
 * The object is read once at creation. Later changes to the object passed
 * in do not affect the instance. There is no module-level default.
 */
export type ArrayConfigType = {
    /**
     * Equality used by every function that has an `equals` option, except
     * `diffArraysByKey`, because its `equals` decides whether two items with
     * the same key changed. The sorted-search functions have no `equals`:
     * `binarySearch` always matches keys by SameValueZero, and so does
     * `getUniqueSorted`.
     * @defaultValue SameValueZero
     */
    equals?: EqualsType<unknown>;
    /**
     * BCP 47 language tag or list, used by the sort functions and the
     * sorted-search functions (`binarySearch`, `insertSorted`, ...).
     * @defaultValue the runtime locale
     */
    locale?: string | readonly string[];
    /**
     * When true, string keys that contain numbers are compared as numbers
     * (`"item2"` before `"item10"`). Used by the same functions as `locale`,
     * except `sortNatural`, which always compares numbers in strings as
     * numbers.
     * @defaultValue false
     */
    numeric?: boolean;
    /**
     * Collator sensitivity for `sortBy`, `sortNatural`, `createComparator`,
     * `isSorted`, and the sorted-search functions.
     * @defaultValue "variant"
     */
    sensitivity?: "base" | "accent" | "case" | "variant";
    /**
     * Where nullish sort keys, `NaN` keys, and invalid-date keys go in `sortBy`,
     * `sortNatural`, `createComparator`, `isSorted`, and the sorted-search
     * functions.
     * @defaultValue "last"
     */
    nulls?: "first" | "last";
    /**
     * Source of randomness for shuffle and sample. Must return a number in
     * `[0, 1)`. A per-call `seed` wins over this function.
     * @defaultValue Math.random
     */
    random?: () => number;
    /**
     * Maximum number of in-flight promises for async helpers on
     * `createAsyncArray`.
     * @defaultValue Infinity
     */
    concurrency?: number;
};
