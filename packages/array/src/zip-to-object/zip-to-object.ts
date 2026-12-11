import type { ZipToObjectArgumentsType } from "./zip-to-object.type.js";
import { readItem } from "../utils/array.util.js";
import { typeError } from "../utils/errors.util.js";
import { readArgumentRecord } from "../utils/argument-record.util.js";
import { assignOwnProperty } from "../utils/record.util.js";

/**
 * Builds a record from keys and values.
 *
 * Each key is stringified with `String`. A symbol key becomes
 * `String(symbol)`, such as `"Symbol(id)"`. `values` may be an array or
 * `(key, index) => unknown`. A missing value is `undefined`. A later
 * duplicate key replaces the earlier one. `keys` and `values` are checked
 * before any record is built.
 *
 * @returns The record, or `undefined` when the argument is not an object.
 * @throws {@link TypeError} When `keys` is not an array, or when `values` is neither an array nor a function.
 */
export function zipToObject(
    zipToObjectArguments: ZipToObjectArgumentsType,
): Record<string, unknown> | undefined;
export function zipToObject(
    zipToObjectArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function zipToObject(
    zipToObjectArguments: object,
): Record<string, unknown> | undefined;
export function zipToObject(
    zipToObjectArguments: unknown,
): Record<string, unknown> | undefined {
    const resolved =
        readArgumentRecord<ZipToObjectArgumentsType>(zipToObjectArguments);
    if (resolved === undefined) return undefined;

    const keys = readKeys(resolved.keys);
    const values = readValues(resolved.values);
    return assignRecord({ keys, values });
}

/**
 * @throws {@link TypeError} When `keys` is not an array.
 */
function readKeys(keys: unknown): readonly unknown[] {
    if (!Array.isArray(keys)) {
        throw typeError({
            functionName: "zipToObject",
            name: "keys",
            requirement: "an array",
            received: keys,
        });
    }

    return keys;
}

/**
 * @throws {@link TypeError} When `values` is neither an array nor a function.
 */
function readValues(
    values: unknown,
): readonly unknown[] | ((key: unknown, index: number) => unknown) {
    if (Array.isArray(values)) return values;
    if (typeof values === "function") {
        return values as (key: unknown, index: number) => unknown;
    }

    throw typeError({
        functionName: "zipToObject",
        name: "values",
        requirement: "an array or a function",
        received: values,
    });
}

/**
 * @param values - An array aligned with `keys`, or a function of each key.
 */
function assignRecord({
    keys,
    values,
}: {
    keys: readonly unknown[];
    values: readonly unknown[] | ((key: unknown, index: number) => unknown);
}): Record<string, unknown> {
    const record: Record<string, unknown> = {};
    for (let index = 0; index < keys.length; index += 1) {
        const key = readItem({ array: keys, index });
        const property = String(key);
        assignOwnProperty({
            target: record,
            key: property,
            value: readValue({ values, key, index }),
        });
    }

    return record;
}

/**
 * @returns The value, or `undefined` when an array has no item there.
 */
function readValue({
    values,
    key,
    index,
}: {
    values: readonly unknown[] | ((key: unknown, index: number) => unknown);
    key: unknown;
    index: number;
}): unknown {
    if (typeof values === "function") return values(key, index);
    if (index < values.length) return readItem({ array: values, index });

    return undefined;
}
