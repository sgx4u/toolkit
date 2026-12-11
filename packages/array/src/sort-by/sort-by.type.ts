import type { DirectionType, SortKeyType } from "../types/sort.type.js";

export type SortByArgumentsType<Item> = {
    /** The array is not mutated. */
    array: readonly Item[];
    /**
     * Sort keys, applied from left to right. An empty list keeps the original order.
     */
    keys: readonly SortKeyType<Item>[];
    /**
     * Default direction. A key can override it.
     * @defaultValue "ascending"
     */
    direction?: DirectionType;
    /**
     * BCP 47 language tag or list. A key can override it.
     * @defaultValue the runtime locale
     */
    locale?: string | readonly string[];
    /**
     * When true, number-like parts of strings compare as numbers.
     * @defaultValue false
     */
    numeric?: boolean;
    /**
     * Collator sensitivity. A key can override it.
     * @defaultValue "variant"
     */
    sensitivity?: "base" | "accent" | "case" | "variant";
    /**
     * Where `null`, `undefined`, `NaN`, and invalid-date keys go. Direction does not flip this.
     * @defaultValue "last"
     */
    nulls?: "first" | "last";
};
