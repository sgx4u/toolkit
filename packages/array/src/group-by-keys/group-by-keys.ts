import type { IterateeType } from "../types/iteratee.type.js";
import type { GroupByKeysArgumentsType } from "./group-by-keys.type.js";
import { copyArray } from "../utils/array.util.js";
import { typeError } from "../utils/errors.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import { assignOwnProperty } from "../utils/record.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Groups items once for each key, nesting one null-prototype record per key.
 *
 * The deepest level is an `Item[]`. An empty `keys` list returns a shallow
 * copy of `array`. Record keys are `String(key)`, so distinct objects share
 * `"[object Object]"`. A symbol key uses `Symbol.prototype.toString`. The
 * return type is `unknown` because the depth follows `keys`.
 *
 * Each iteratee is called with the item, its index in the group being
 * split, and that group. The first key sees the original array.
 *
 * @returns The nested groups as null-prototype records, a shallow copy when `keys` is empty, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `keys` is not an array, or any entry is not an iteratee.
 */
export function groupByKeys<Item>(
    groupByKeysArguments: GroupByKeysArgumentsType<Item>,
): unknown;
export function groupByKeys(groupByKeysArguments: unknown): unknown;
export function groupByKeys(groupByKeysArguments: unknown): unknown {
    const resolved =
        readArgumentRecord<GroupByKeysArgumentsType<unknown>>(
            groupByKeysArguments,
        );
    if (resolved === undefined) return undefined;
    if (!Array.isArray(resolved.keys)) {
        throw typeError({
            functionName: "groupByKeys",
            name: "keys",
            requirement: "an array",
            received: resolved.keys,
        });
    }

    for (const key of resolved.keys) {
        assertIteratee({
            functionName: "groupByKeys",
            name: "keys",
            value: key,
        });
    }

    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    const readers = (resolved.keys as readonly IterateeType<unknown>[]).map(
        (key) => resolveIteratee(key),
    );
    if (readers.length === 0) return copyArray(array);

    return nestGroups({ array, readers, depth: 0 });
}

/**
 * Groups `array` at `depth`, then groups each bucket by the next key.
 *
 * @returns A record, or an `Item[]` at the last level.
 */
function nestGroups<Item>({
    array,
    readers,
    depth,
}: {
    array: readonly Item[];
    readers: readonly ((
        item: Item,
        index: number,
        array: readonly Item[],
    ) => unknown)[];
    depth: number;
}): Record<string, unknown> {
    const read = readers[depth] as (
        item: Item,
        index: number,
        array: readonly Item[],
    ) => unknown;
    const buckets = new Map<string, Item[]>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const key = stringKey(read(item, index, array));
        const existing = buckets.get(key);
        if (existing === undefined) {
            buckets.set(key, [item]);
            continue;
        }

        existing.push(item);
    }

    const result = Object.create(null) as Record<string, unknown>;
    const lastLevel = depth === readers.length - 1;
    for (const [key, items] of buckets) {
        assignOwnProperty({
            target: result,
            key,
            value: lastLevel
                ? items
                : nestGroups({ array: items, readers, depth: depth + 1 }),
        });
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
