import type { SearchFieldSourceType } from "../types/search-field.type.js";

/** One facet: a property of the items that a list is filtered by. */
export type FacetType<Item, Name extends string = string> = {
    /** The name of the facet, as `selected` uses it. */
    name: Name;
    /**
     * The property name or the function that gives the value, or the values,
     * of an item. A property that holds something else than text, a number or
     * a list of them is not counted, so give a function for a boolean.
     */
    by: SearchFieldSourceType<Item>;
};

export type GetFacetsArgumentsType<Item, Name extends string = string> = {
    /** The items to filter and count. */
    items: readonly Item[];
    /** The facets, in the order of the result. */
    facets: readonly FacetType<Item, Name>[];
    /**
     * The ticked values by facet name. An item passes a facet when it holds
     * one of them; a facet with no name here, or with an empty list, lets
     * every item pass. A name that is not a facet, as an old link may carry,
     * is ignored. Values are compared as text, so `"41"` from a URL ticks the
     * number `41`.
     *
     * @defaultValue Nothing is ticked.
     */
    selected?: Readonly<
        Partial<Record<NoInfer<Name>, readonly (string | number)[]>>
    >;
};

/** One value of a facet. */
export type FacetValueType = {
    /**
     * The value as the first item that holds it gives it, or as `selected`
     * gives it when no item holds it.
     */
    value: string | number;
    /**
     * How many items hold the value and pass the selections of every other
     * facet.
     */
    count: number;
    /** Whether `selected` holds the value. */
    isSelected: boolean;
};

/** One facet with its values. */
export type FacetResultType<Name extends string = string> = {
    /** The name of the facet. */
    name: Name;
    /** The values, the highest count first. */
    values: FacetValueType[];
};

export type GetFacetsResultType<Item, Name extends string = string> = {
    /** The items that pass every facet, in their order. */
    items: Item[];
    /** The facets, in the order they were given. */
    facets: FacetResultType<Name>[];
};
