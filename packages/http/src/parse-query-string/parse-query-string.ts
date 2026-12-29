import { assertCount } from "../utils/assert-number.util.js";
import { addToNameTree, buildNameObject } from "../utils/name-tree.util.js";
import type { NameTreeType } from "../utils/name-tree.util.js";
import { decodeQueryText } from "../utils/percent.util.js";
import type {
    ParseQueryStringArgumentsType,
    QueryParsedType,
} from "./parse-query-string.type.js";

/** The values of the pairs read so far, by name. */
type PairTreeType = NameTreeType<string | number | boolean>;

/** The settings of one call with their defaults. */
type ReadSettingsType = Required<
    Omit<ParseQueryStringArgumentsType, "text" | "nested">
> & { nested: "bracket" | undefined };

/**
 * Parses a query string into an object.
 *
 * Pairs are read as `URLSearchParams` reads them: `+` is a space and a broken
 * escape stays as it is. A name that appears once gives a string and a name
 * that repeats gives a list. A pair without `=` has an empty value. With
 * `nested`, `a[b]=1` gives an object, `a[]=1` a list, and keys `0`, `1` and so
 * on a list; a name with unmatched brackets stays as written, and of a value
 * and an object under one name the later one wins. A pair named `__proto__`
 * is left out, and so is a nested key `__proto__`, `constructor` or
 * `prototype`, so the result cannot reach a prototype. A query with more
 * pairs than `maximumKeys`, or a name deeper than `maximumDepth`, gives
 * `undefined`, and so does a name deeper than 1,000 keys whatever the limit.
 *
 * @throws {RangeError} When `maximumDepth` or `maximumKeys` is not a positive
 * integer or `Infinity`.
 * @example
 * parseQueryString("?q=a+b&tag=x&tag=y") // { q: "a b", tag: ["x", "y"] }
 * parseQueryString({ text: "page=2&id=007", parseNumbers: true }) // { page: 2, id: "007" }
 * parseQueryString({ text: "filter[status]=open", nested: "bracket" }) // { filter: { status: "open" } }
 * @see {@link formatQueryString} Writes an object as a query string.
 */
export function parseQueryString(
    input: string | ParseQueryStringArgumentsType,
): QueryParsedType | undefined {
    const {
        text,
        arrayFormat = "repeat",
        nested,
        parseNumbers = false,
        parseBooleans = false,
        maximumDepth = 5,
        maximumKeys = 1000,
    } = typeof input === "string" ? { text: input } : input;
    assertCount({
        functionName: "parseQueryString",
        name: "maximumDepth",
        value: maximumDepth,
        minimum: 1,
    });
    assertCount({
        functionName: "parseQueryString",
        name: "maximumKeys",
        value: maximumKeys,
        minimum: 1,
    });
    const settings: ReadSettingsType = {
        arrayFormat,
        nested,
        parseNumbers,
        parseBooleans,
        maximumDepth,
        maximumKeys,
    };

    const pairs = text
        .replace(/^\?/, "")
        .split("&")
        .filter((pair) => pair !== "");
    if (pairs.length > maximumKeys) return undefined;

    const tree: PairTreeType = new Map();
    for (const pair of pairs) {
        if (!addPair({ tree, pair, settings })) return undefined;
    }

    return buildNameObject(tree);
}

/** Adds one pair to the tree, or gives `false` when its name is too deep. */
function addPair({
    tree,
    pair,
    settings,
}: {
    tree: PairTreeType;
    pair: string;
    settings: ReadSettingsType;
}): boolean {
    const equals = pair.indexOf("=");
    const name = decodeQueryText(equals === -1 ? pair : pair.slice(0, equals));
    const raw = equals === -1 ? "" : pair.slice(equals + 1);
    const values = (
        settings.arrayFormat === "comma" ? raw.split(",") : [raw]
    ).map((value) => readValue(decodeQueryText(value), settings));

    return addToNameTree({ tree, name, values, settings });
}

/** Turns a text into a number or a boolean when the settings ask for it. */
function readValue(
    text: string,
    { parseNumbers, parseBooleans }: ReadSettingsType,
): string | number | boolean {
    if (parseBooleans && (text === "true" || text === "false")) {
        return text === "true";
    }

    const number = Number(text);
    if (parseNumbers && Number.isFinite(number) && String(number) === text) {
        return number;
    }

    return text;
}
