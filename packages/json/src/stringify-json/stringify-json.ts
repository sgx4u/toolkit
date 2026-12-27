import { reviveLargeInteger } from "../utils/large-integer.util.js";
import { writeSortedJson } from "../utils/write-sorted-json.util.js";
import type { StringifyJsonArgumentsType } from "./stringify-json.type.js";

/**
 * Writes a value as JSON text, and returns `undefined` instead of throwing.
 *
 * It follows `JSON.stringify`: `toJSON` is called, and `undefined` properties
 * are left out. A `bigint` is written as a number when `isKeepingLargeIntegers`
 * is set. A cycle, a `bigint` without that option, nesting too deep for the
 * engine and a value with no JSON form, such as a function, return `undefined`.
 *
 * @throws Error when `isKeepingLargeIntegers` is set and the engine has no
 * `JSON.rawJSON`.
 * @example
 * stringifyJson({ value: { b: 1, a: 2 }, sortKeys: true }); // '{"a":2,"b":1}'
 * stringifyJson({ value: [1], space: 2 }); // "[\n  1\n]"
 * stringifyJson({ value: 1n }); // undefined
 * stringifyJson({ value: { id: 12345678901234567890n }, isKeepingLargeIntegers: true }); // '{"id":12345678901234567890}'
 * @see {@link parseJson} Reads such a number back as a `bigint`.
 * @see {@link toJsonValue}
 * @see {@link serializeTypedJson}
 */
export function stringifyJson({
    value,
    space,
    sortKeys,
    isKeepingLargeIntegers,
}: StringifyJsonArgumentsType): string | undefined {
    const writeBigInt = isKeepingLargeIntegers
        ? createBigIntReplacer()
        : undefined;
    try {
        const text = JSON.stringify(value, writeBigInt, space) as
            string | undefined;
        if (text === undefined || !sortKeys) return text;

        const indent =
            typeof space === "number"
                ? " ".repeat(Math.max(0, Math.min(10, space)))
                : (space ?? "").slice(0, 10);

        const data: unknown = isKeepingLargeIntegers
            ? JSON.parse(text, reviveLargeInteger)
            : JSON.parse(text);

        return writeSortedJson(data, indent);
    } catch {
        return undefined;
    }
}

/** Returns a replacer that writes each `bigint` as its digits. */
function createBigIntReplacer(): (key: string, value: unknown) => unknown {
    const { rawJSON } = JSON as { rawJSON?: (text: string) => unknown };
    if (!rawJSON) {
        throw new Error(
            "stringifyJson: isKeepingLargeIntegers needs an engine that has JSON.rawJSON",
        );
    }

    return (_key, value) =>
        typeof value === "bigint" ? rawJSON(value.toString()) : value;
}
