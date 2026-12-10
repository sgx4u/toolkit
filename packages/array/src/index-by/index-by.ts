import type { IterateeType } from "../types/iteratee.type.js";
import type { IndexByArgumentsType } from "./index-by.type.js";
import { describeReceived } from "@sgx4u/internal";
import { assertChoice } from "../utils/errors.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import { assignOwnProperty } from "../utils/record.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

const conflictNames = ["first", "last", "throw"] as const;

/**
 * Keeps one item for each string key.
 *
 * The key is `String(by(item))`. Distinct objects share
 * `"[object Object]"`. A symbol key uses `Symbol.prototype.toString`.
 * `onConflict` defaults to `"last"`. `"first"` keeps the earliest item.
 * `"throw"` throws when a key is repeated. Unknown `onConflict` names throw
 * before the array is read.
 *
 * @returns A null-prototype record of one item per key, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is not a property key or a function.
 * @throws {@link RangeError} When `onConflict` is not `"first"`, `"last"`, or `"throw"`, or when it is `"throw"` and a key is repeated.
 */
export function indexBy<Item>(
    indexByArguments: IndexByArgumentsType<Item>,
): Record<string, Item> | undefined;
export function indexBy(
    indexByArguments: unknown,
): Record<string, unknown> | undefined;
export function indexBy(
    indexByArguments: unknown,
): Record<string, unknown> | undefined {
    const resolved =
        readArgumentRecord<IndexByArgumentsType<unknown>>(indexByArguments);
    if (resolved === undefined) return undefined;

    assertIteratee({ functionName: "indexBy", name: "by", value: resolved.by });
    assertChoice({
        functionName: "indexBy",
        name: "onConflict",
        value: resolved.onConflict,
        choices: conflictNames,
    });
    const onConflict = resolved.onConflict ?? "last";
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    const read = resolveIteratee(resolved.by as IterateeType<unknown>);
    return indexItems({ array, read, onConflict });
}

/**
 * Writes one item per string key.
 *
 * @throws {@link RangeError} When `onConflict` is `"throw"` and a key repeats.
 */
function indexItems<Item>({
    array,
    read,
    onConflict,
}: {
    array: readonly Item[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
    onConflict: "first" | "last" | "throw";
}): Record<string, Item> {
    const result = Object.create(null) as Record<string, Item>;
    const seen = new Set<string>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const key = stringKey(read(item, index, array));
        if (seen.has(key)) {
            if (onConflict === "throw") {
                throw new RangeError(
                    `indexBy: expected "by" not to produce a duplicate key while "onConflict" is "throw", but received ${describeReceived(String(key))}.`,
                );
            }

            if (onConflict === "first") {
                continue;
            }
        } else {
            seen.add(key);
        }
        assignOwnProperty({ target: result, key, value: item });
    }

    return result;
}

/**
 * Text used as a record key.
 *
 * @returns `String(key)`, or the symbol's own text when `key` is a symbol.
 */
function stringKey(key: unknown): string {
    if (typeof key === "symbol") return key.toString();

    return String(key);
}
