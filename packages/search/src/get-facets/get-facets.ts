import { readFieldValues } from "../utils/search-field.util.js";
import type {
    FacetResultType,
    FacetType,
    FacetValueType,
    GetFacetsArgumentsType,
    GetFacetsResultType,
} from "./get-facets.type.js";

/** A facet while its values are counted, each value under its text. */
type TallyType<Item, Name extends string> = {
    facet: FacetType<Item, Name>;
    ticked: readonly (string | number)[];
    tickedTexts: Set<string>;
    values: Map<string, FacetValueType>;
};

/**
 * Filters a list by the ticked values of several facets, and counts the values
 * of each facet, as the filter sidebar of a shop does.
 *
 * An item passes when it passes every facet, and it passes a facet when it
 * holds one of its ticked values. The count of a value is the number of items
 * that hold it and pass every other facet, so ticking a value does not turn
 * the other values of its own facet to `0`.
 *
 * A list value, such as tags, counts an item once for each different value.
 * `null`, `undefined` and an empty list give no value, and an empty string is
 * a value. Values are compared as text, case and spaces included, so `1` and
 * `"1"` are one value.
 *
 * The values of a facet are ordered by count, highest first. Equal counts keep
 * the order in which the items first hold the values. A value with count `0`
 * is left out unless it is ticked; a ticked one that no item holds comes after
 * the others with count `0`. The items returned are the same objects in a new
 * array. Each function of a facet is called once for each item. Nothing throws
 * and no input is mutated.
 *
 * @returns The items that pass, and each facet with its values.
 * @example
 * const shoes = [
 *     { brand: "Acme", color: "red" },
 *     { brand: "Acme", color: "blue" },
 *     { brand: "Zenith", color: "red" },
 * ];
 * const result = getFacets({
 *     items: shoes,
 *     facets: [{ name: "brand", by: "brand" }, { name: "color", by: "color" }],
 *     selected: { brand: ["Acme"] },
 * });
 * result.items.length
 * // 2
 * result.facets[0]?.values
 * // [{ value: "Acme", count: 2, isSelected: true }, { value: "Zenith", count: 1, isSelected: false }]
 * result.facets[1]?.values
 * // [{ value: "red", count: 1, isSelected: false }, { value: "blue", count: 1, isSelected: false }]
 * @see {@link searchItems} Searches the list by what was typed.
 * @see {@link matchesSearchQuery} Filters the list by a search query.
 */
export function getFacets<Item, Name extends string>({
    items,
    facets,
    selected,
}: GetFacetsArgumentsType<Item, Name>): GetFacetsResultType<Item, Name> {
    const tallies = facets.map((facet) =>
        createTally(
            facet,
            // An own key only, so a name such as `constructor` reads nothing.
            selected && Object.hasOwn(selected, facet.name)
                ? selected[facet.name]
                : [],
        ),
    );
    const passing: Item[] = [];
    for (const item of items) {
        const held = tallies.map((tally) => readValues(item, tally));
        const failed = tallies.filter(
            ({ tickedTexts }, index) =>
                tickedTexts.size > 0 &&
                !held[index]!.some((value) => value.isSelected),
        );
        if (failed.length === 0) passing.push(item);
        for (const [index, tally] of tallies.entries()) {
            // A facet counts an item that no other facet turns away.
            if (failed.length > (failed[0] === tally ? 1 : 0)) continue;

            for (const value of held[index]!) value.count += 1;
        }
    }

    return { items: passing, facets: tallies.map(toFacetResult) };
}

/** The empty counts of one facet. */
function createTally<Item, Name extends string>(
    facet: FacetType<Item, Name>,
    ticked: readonly (string | number)[] = [],
): TallyType<Item, Name> {
    return {
        facet,
        ticked,
        tickedTexts: new Set(ticked.map(String)),
        values: new Map(),
    };
}

/** The different values an item holds for one facet, added when first seen. */
function readValues<Item, Name extends string>(
    item: Item,
    { facet: { by }, tickedTexts, values }: TallyType<Item, Name>,
): FacetValueType[] {
    const held = new Set<FacetValueType>();
    for (const value of readFieldValues(item, by)) {
        held.add(toValue(values, value, tickedTexts));
    }

    return [...held];
}

/** The values of a facet as they are returned. */
function toFacetResult<Item, Name extends string>({
    facet,
    ticked,
    tickedTexts,
    values,
}: TallyType<Item, Name>): FacetResultType<Name> {
    // A ticked value that no item holds is still listed, to be unticked.
    for (const value of ticked) toValue(values, value, tickedTexts);

    return {
        name: facet.name,
        // The sort is stable, so equal counts keep the first-seen order.
        values: [...values.values()]
            .filter((entry) => entry.count > 0 || entry.isSelected)
            .sort((left, right) => right.count - left.count),
    };
}

/** The entry of `value`, made with count `0` when there is none. */
function toValue(
    values: Map<string, FacetValueType>,
    value: string | number,
    tickedTexts: ReadonlySet<string>,
): FacetValueType {
    const text = String(value);
    let entry = values.get(text);
    if (entry === undefined) {
        entry = { value, count: 0, isSelected: tickedTexts.has(text) };
        values.set(text, entry);
    }

    return entry;
}
