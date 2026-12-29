import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import type { JsonValueType } from "../chunk-json/chunk-json.type.js";
import { assertMaxTokens } from "../utils/chunk-options.util.js";
import { findLastFit } from "../utils/last-fit.util.js";
import type {
    TruncateJsonToTokensArgumentsType,
    TruncateJsonToTokensResultType,
} from "./truncate-json-to-tokens.type.js";

/** How many characters of a string are worth one item of an array when both are cut. */
const charactersPerItem = 20;

/**
 * Shortens a JSON value to a token limit and returns valid JSON text.
 *
 * A value whose `JSON.stringify` text fits is returned as that text. The value
 * is read as `JSON.stringify` writes it, so a key whose value is `undefined` is
 * left out, as in `chunkJson`. Otherwise long strings are cut and long arrays
 * lose their later items, both together: one length limit holds for every
 * string and one for every array, and about 20 characters of a string are kept
 * for each item of an array. When not one item of each array fits that way, one
 * is kept if it fits with shorter strings. What is left of the limit then goes
 * to longer strings, after that to more items, and last to strings again. A cut
 * string ends with `… (N more characters)`, and a cut array ends with the item
 * `… (N more items)`; one that the note would not make shorter stays whole.
 * Every object key stays. The cut is the same for the same value and limit. The
 * input is not changed.
 *
 * @returns The JSON text, whether it was shortened, and its token count.
 * @throws {@link RangeError} When `maxTokens` is not a positive integer.
 * @throws {@link RangeError} When even the smallest form of the value does not fit.
 * @example
 * truncateJsonToTokens({
 *     value: {
 *         title: "Hello wonderful world of tokens",
 *         items: ["alpha passage", "beta passage", "gamma passage", "delta passage"],
 *     },
 *     maxTokens: 100,
 *     countTokens: (text) => text.length,
 * }).json
 * // '{"title":"Hello wonderful world of tokens","items":["alpha passage","… (3 more items)"]}'
 * @see {@link chunkJson} Splits a JSON value into valid JSON chunks.
 * @see {@link truncateTextToTokens} Shortens a plain text instead of JSON.
 */
export function truncateJsonToTokens({
    value,
    maxTokens,
    countTokens = estimateTokenCount,
}: TruncateJsonToTokensArgumentsType): TruncateJsonToTokensResultType {
    assertMaxTokens("truncateJsonToTokens", maxTokens);
    const parsed = JSON.parse(JSON.stringify(value)) as JsonValueType;
    const full = JSON.stringify(parsed);
    const fullCount = countTokens(full);
    if (fullCount <= maxTokens) {
        return { json: full, truncated: false, tokenCount: fullCount };
    }

    const write = (stringLimit: number, arrayLimit: number): string =>
        JSON.stringify(applyLimits(parsed, stringLimit, arrayLimit));
    const fits = (stringLimit: number, arrayLimit: number): boolean =>
        countTokens(write(stringLimit, arrayLimit)) <= maxTokens;
    const longest = findLongest(parsed);

    const shared = findLastFit(
        -1,
        Math.max(Math.ceil(longest.string / charactersPerItem), longest.array),
        (limit) => fits(limit * charactersPerItem, limit),
    );
    if (shared === -1) {
        // The note can count more than the short text it replaces.
        const json = JSON.stringify(shortenByTokens(parsed, countTokens));
        const tokenCount = countTokens(json);
        if (tokenCount <= maxTokens) {
            return { json, truncated: true, tokenCount };
        }

        throw new RangeError(
            `truncateJsonToTokens: maxTokens must be at least the token count of the smallest JSON form, received ${maxTokens}`,
        );
    }

    // With no item kept, longer strings cannot bring one back, so one item
    // of each array is kept first when its strings can be cut to fit.
    const keptItems = shared === 0 && fits(0, 1) ? 1 : shared;
    const sharedStringLimit = shared * charactersPerItem;
    const fittingStringLimit = findLastFit(
        sharedStringLimit,
        longest.string,
        (limit) => fits(limit, keptItems),
    );
    const stringLimit = findSmallestSame({
        low: sharedStringLimit,
        high: fittingStringLimit,
        write: (limit) => write(limit, keptItems),
    });
    const arrayLimit = findLastFit(keptItems, longest.array, (limit) =>
        fits(stringLimit, limit),
    );
    // The items that came back can leave room for longer strings.
    const finalStringLimit = findLastFit(stringLimit, longest.string, (limit) =>
        fits(limit, arrayLimit),
    );
    const json = write(finalStringLimit, arrayLimit);

    return { json, truncated: true, tokenCount: countTokens(json) };
}

/** Rewrites strings and arrays that are over the given limits. */
function applyLimits(
    value: JsonValueType,
    stringLimit: number,
    arrayLimit: number,
): JsonValueType {
    if (typeof value === "string") return shortenString(value, stringLimit);
    if (Array.isArray(value)) {
        const items = value.map((item) =>
            applyLimits(item, stringLimit, arrayLimit),
        );

        return shortenArray(items, arrayLimit);
    }
    if (value !== null && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                applyLimits(item, stringLimit, arrayLimit),
            ]),
        );
    }

    return value;
}

/** The lengths of the longest string and of the longest array in a value. */
function findLongest(value: JsonValueType): { string: number; array: number } {
    if (typeof value === "string") return { string: value.length, array: 0 };
    const longest = {
        string: 0,
        array: Array.isArray(value) ? value.length : 0,
    };
    if (value === null || typeof value !== "object") return longest;

    for (const item of Object.values(value)) {
        const inner = findLongest(item);
        longest.string = Math.max(longest.string, inner.string);
        longest.array = Math.max(longest.array, inner.array);
    }

    return longest;
}

/**
 * Cuts every string and array to its note alone, but leaves one whole when the
 * note counts as many tokens.
 */
function shortenByTokens(
    value: JsonValueType,
    countTokens: (text: string) => number,
): JsonValueType {
    if (value === null || typeof value !== "object") {
        return typeof value === "string"
            ? pickSmaller(value, shortenString(value, 0), countTokens)
            : value;
    }
    if (!Array.isArray(value)) {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                shortenByTokens(item, countTokens),
            ]),
        );
    }

    return pickSmaller(
        value.map((item) => shortenByTokens(item, countTokens)),
        shortenArray(value, 0),
        countTokens,
    );
}

/**
 * The smallest limit in `[low, high]` that writes the same text as `high`. A
 * string limit above it lengthens no kept string, and would only make the
 * strings of the items added next longer. No token is counted.
 */
function findSmallestSame({
    low,
    high,
    write,
}: {
    low: number;
    high: number;
    write: (limit: number) => string;
}): number {
    const text = write(high);
    let left = low;
    let right = high;
    while (left < right) {
        const middle = Math.floor((left + right) / 2);
        if (write(middle) === text) right = middle;
        else left = middle + 1;
    }

    return left;
}

/**
 * Keeps the start of a string and says how many characters were left out. A
 * string that the note would not make shorter stays whole.
 */
function shortenString(text: string, limit: number): string {
    // Half of a surrogate pair is not a character.
    const kept = text.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "");
    const omitted = text.length - kept.length;
    const shortened = `${kept}… (${omitted} more ${omitted === 1 ? "character" : "characters"})`;

    return shortened.length < text.length ? shortened : text;
}

/**
 * Keeps the first items of an array and says how many were left out. An array
 * that the note would not make shorter stays whole.
 */
function shortenArray(items: JsonValueType[], limit: number): JsonValueType[] {
    const omitted = items.length - limit;
    if (omitted <= 0) return items;
    const note = `… (${omitted} more ${omitted === 1 ? "item" : "items"})`;

    return JSON.stringify(items.slice(limit)).length >
        JSON.stringify([note]).length
        ? [...items.slice(0, limit), note]
        : items;
}

/** Returns the second value when its JSON counts fewer tokens. */
function pickSmaller(
    whole: JsonValueType,
    short: JsonValueType,
    countTokens: (text: string) => number,
): JsonValueType {
    return countTokens(JSON.stringify(short)) <
        countTokens(JSON.stringify(whole))
        ? short
        : whole;
}
