import type { FuzzyMatchRangeType } from "../find-fuzzy-matches/find-fuzzy-matches.type.js";
import type { SearchFieldSourceType } from "../types/search-field.type.js";

/**
 * A field to search: a source, or a source with a weight.
 *
 * A property that holds something else than text, a number or a list of them
 * is not searched.
 */
export type SearchFieldType<Item> =
    | SearchFieldSourceType<Item>
    | {
          /** The property name or the function that gives the text. */
          by: SearchFieldSourceType<Item>;
          /**
           * How much a match in this field counts, next to the other fields.
           * A weight that is not a finite number above `0` leaves the field
           * out.
           *
           * @defaultValue `1`
           */
          weight?: number;
      };

export type SearchItemsArgumentsType<Item> = {
    /** The items to search, in the order that breaks ties. */
    items: readonly Item[];
    /** What was typed. A query with no letter or digit matches every item. */
    query: string;
    /** The fields to search. With no field, no query matches. */
    fields: readonly SearchFieldType<Item>[];
    /**
     * How many results to return.
     * A fraction is cut to a whole number, and a negative number or `NaN`
     * counts as `0`, which returns an empty array.
     *
     * @defaultValue Every result is returned.
     */
    limit?: number;
    /**
     * Results with a lower score are left out. It does not apply to a query
     * with no letter or digit.
     *
     * @defaultValue `0`
     */
    minimumScore?: number;
};

/** The matched parts of one field value. */
export type SearchItemMatchType<Item> = {
    /** The property name, or the index in `fields` of a function. */
    field: (keyof Item & string) | number;
    /** The value that matched, one entry of a list. */
    text: string;
    /**
     * Matched spans of `text`, in order, as half-open UTF-16 ranges, for
     * highlighting.
     */
    ranges: FuzzyMatchRangeType[];
};

/** One item that matched the query. */
export type SearchedItemType<Item> = {
    /** The item. */
    item: Item;
    /** Index of the item in `items`. */
    index: number;
    /** From 0 to 1. Higher is a better match. */
    score: number;
    /** The field values with a match, in the order of `fields`. */
    matches: SearchItemMatchType<Item>[];
};
