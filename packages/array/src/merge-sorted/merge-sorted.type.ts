import type { IterateeType } from "../types/iteratee.type.js";
import type { DirectionType } from "../types/sort.type.js";

export type MergeSortedArgumentsType<Item> = {
    /**
     * The first sorted array. On a tie, its item is taken first.
     */
    first: readonly Item[];
    /** The second sorted array. */
    second: readonly Item[];
    /**
     * Property key or function. Omit it to compare the items themselves.
     * @defaultValue the item
     */
    by?: IterateeType<Item>;
    /**
     * BCP 47 language tag or list. Use the locale both arrays were sorted with.
     * @defaultValue the runtime locale
     */
    locale?: string | readonly string[];
    /**
     * When true, number-like parts of strings compare as numbers.
     * @defaultValue false
     */
    numeric?: boolean;
    /**
     * The direction the array was sorted in.
     * @defaultValue "ascending"
     */
    direction?: DirectionType;
    /**
     * The collator sensitivity the array was sorted with.
     * @defaultValue "variant"
     */
    sensitivity?: "base" | "accent" | "case" | "variant";
    /**
     * Where `null`, `undefined`, `NaN`, and invalid-date keys sit. Direction does not flip this.
     * @defaultValue "last"
     */
    nulls?: "first" | "last";
};
