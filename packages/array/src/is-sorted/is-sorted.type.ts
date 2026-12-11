import type { DirectionType, SortKeyType } from "../types/sort.type.js";

export type IsSortedArgumentsType<Item> = {
    /** An empty array and a one-item array are sorted. */
    array: readonly Item[];
    /**
     * Sort keys. Omit them to compare the items themselves.
     * @defaultValue the item, with the call-level direction
     */
    keys?: readonly SortKeyType<Item>[];
    /**
     * Direction used when a key does not set one.
     * @defaultValue "ascending"
     */
    direction?: DirectionType;
    /**
     * BCP 47 language tag or list.
     * @defaultValue the runtime locale
     */
    locale?: string | readonly string[];
    /**
     * When true, number-like parts of strings compare as numbers.
     * @defaultValue false
     */
    numeric?: boolean;
    /**
     * Collator sensitivity.
     * @defaultValue "variant"
     */
    sensitivity?: "base" | "accent" | "case" | "variant";
    /**
     * Where `null`, `undefined`, `NaN`, and invalid-date keys go.
     * @defaultValue "last"
     */
    nulls?: "first" | "last";
};
