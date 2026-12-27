import { encodePercent } from "../utils/percent.util.js";
import type {
    FormatQueryStringArgumentsType,
    QueryInputType,
    QueryInputValueType,
    QueryValueType,
} from "./format-query-string.type.js";

/** The settings that hold for every name of one call. */
type WriteSettingsType = Omit<FormatQueryStringArgumentsType, "query"> & {
    pairs: string[];
};

/**
 * Writes an object as a query string, without the leading `?`.
 *
 * Names and values are percent-encoded, so a space is `%20`. `null`,
 * `undefined` and an empty list are left out, and an empty string is written
 * as `a=`. With `nested`, an object is written as `filter[status]=open` with
 * the brackets encoded, and a list that holds objects or lists is written by
 * index, such as `items[0][price]=1`. A `null` in such a list leaves a gap in
 * the indexes, so {@link parseQueryString} reads it back as an object.
 *
 * @throws {RangeError} When `query` holds an object, or a list inside a list,
 * and `nested` is not set.
 * @example
 * formatQueryString({ query: { q: "a b", page: 2, tag: ["x", "y"] } }) // "q=a%20b&page=2&tag=x&tag=y"
 * formatQueryString({ query: { id: [1, 2] }, arrayFormat: "comma" }) // "id=1,2"
 * formatQueryString({ query: { filter: { status: "open" } }, nested: "bracket" }) // "filter%5Bstatus%5D=open"
 * @see {@link parseQueryString} Reads a query string back.
 * @see {@link setQueryParameters} Changes the query of a URL.
 */
export function formatQueryString(
    formatQueryStringArguments: FormatQueryStringArgumentsType,
): string {
    const { query, ...options } = formatQueryStringArguments;
    const settings: WriteSettingsType = { ...options, pairs: [] };

    for (const [name, value] of listEntries(query, options.sortKeys)) {
        writeValue({ name: encodePercent(name), value, settings });
    }

    return settings.pairs.join("&");
}

/** The entries of an object, in its order or sorted by name. */
function listEntries(
    query: QueryInputType,
    sortKeys: boolean | undefined,
): [string, QueryInputValueType][] {
    const entries = Object.entries(query);
    if (sortKeys) entries.sort(([a], [b]) => (a < b ? -1 : 1));

    return entries;
}

/** Adds the pairs of one value under an already encoded name. */
function writeValue({
    name,
    value,
    settings,
}: {
    name: string;
    value: QueryInputValueType;
    settings: WriteSettingsType;
}): void {
    if (value === null || value === undefined) return;
    if (isFlatList(value)) {
        writeList({ name, values: value, settings });
        return;
    }
    if (typeof value !== "object") {
        settings.pairs.push(`${name}=${encodePercent(String(value))}`);
        return;
    }
    if (settings.nested !== "bracket") {
        throw new RangeError(
            "formatQueryString: query must be flat unless nested is set, received a nested value",
        );
    }

    const entries = Array.isArray(value)
        ? [...value.entries()].map(
              ([index, item]) => [String(index), item] as const,
          )
        : listEntries(value as QueryInputType, settings.sortKeys);
    for (const [key, item] of entries) {
        writeValue({
            name: `${name}%5B${encodePercent(key)}%5D`,
            value: item,
            settings,
        });
    }
}

/** Whether a value is a list of plain values. */
function isFlatList(value: unknown): value is readonly QueryValueType[] {
    return (
        Array.isArray(value) &&
        value.every((item) => item === null || typeof item !== "object")
    );
}

/** Adds the pairs of a list of plain values in the chosen array format. */
function writeList({
    name,
    values,
    settings,
}: {
    name: string;
    values: readonly QueryValueType[];
    settings: WriteSettingsType;
}): void {
    const texts = values
        .filter((value) => value !== null && value !== undefined)
        .map((value) => encodePercent(String(value)));

    if (settings.arrayFormat === "comma") {
        if (texts.length > 0) settings.pairs.push(`${name}=${texts.join(",")}`);
        return;
    }

    const written = settings.arrayFormat === "bracket" ? `${name}%5B%5D` : name;
    for (const text of texts) settings.pairs.push(`${written}=${text}`);
}
