import type { IterateeType } from "./iteratee.type.js";

/** Sort direction. */
export type DirectionType = "ascending" | "descending";

/**
 * How keys are compared. Every sort, merge and sorted search takes these, so an
 * array sorted with some options can be searched with the same options.
 *
 * Numbers, bigints, booleans and dates compare by value. Every other key
 * compares as text through `Intl.Collator`.
 */
export type SortOptionsType = {
    /**
     * Sort direction. It does not move the `nulls` placement.
     *
     * @defaultValue `"ascending"`
     */
    direction?: DirectionType;
    /**
     * BCP 47 language tag or list for text keys.
     *
     * @defaultValue The runtime locale.
     */
    locale?: string | readonly string[];
    /**
     * When true, number-like parts of text keys compare as numbers.
     *
     * @defaultValue `false`
     */
    numeric?: boolean;
    /**
     * Collator sensitivity. `"base"` ignores case and accents.
     *
     * @defaultValue `"variant"`
     */
    sensitivity?: "base" | "accent" | "case" | "variant";
    /**
     * Where `null`, `undefined`, `NaN` and invalid-date keys go.
     *
     * @defaultValue `"last"`
     */
    nulls?: "first" | "last";
};

/**
 * One sort key: a property key, a function, or an object that gives the
 * property key or function as `by` and overrides the call-level options for
 * this key only.
 */
export type SortKeyType<Item> =
    | IterateeType<Item>
    | (SortOptionsType & {
          /** Property key or function that produces this key's value. */
          by: IterateeType<Item>;
      });

/** The options of a search or merge over one key. */
export type SortedSearchOptionsType<Item> = SortOptionsType & {
    /**
     * Property key or function that produces the key. Omit it to compare the
     * items themselves.
     *
     * @defaultValue The item.
     */
    by?: IterateeType<Item>;
};
