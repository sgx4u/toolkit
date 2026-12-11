import type { DirectionType } from "../types/sort.type.js";
import type { IterateeType } from "../types/iteratee.type.js";

export type SortNaturalArgumentsType<Item> = {
    /** The array is not mutated. */
    array: readonly Item[];
    /**
     * Property key or function. Omit it to sort the items themselves.
     * @defaultValue the item
     */
    by?: IterateeType<Item>;
    /**
     * Sort direction. Null placement does not flip with this.
     * @defaultValue "ascending"
     */
    direction?: DirectionType;
    /**
     * BCP 47 language tag or list.
     * @defaultValue the runtime locale
     */
    locale?: string | readonly string[];
    /**
     * Where `null`, `undefined`, `NaN`, and invalid-date keys go.
     * @defaultValue "last"
     */
    nulls?: "first" | "last";
    /**
     * Collator sensitivity. `"base"` ignores case and accents.
     * @defaultValue "variant"
     */
    sensitivity?: "base" | "accent" | "case" | "variant";
};
