import type { IterateeType } from "../types/iteratee.type.js";
import type { CountByArgumentsType } from "./count-by.type.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { assignOwnProperty } from "../utils/record.util.js";

/**
 * Counts items by a string key, in first-seen key order.
 *
 * The key is `String(by(item))`. Distinct objects share
 * `"[object Object]"`. A symbol key uses `Symbol.prototype.toString`.
 * `NaN` counts with `NaN` because both stringify to `"NaN"`. `-0` counts
 * with `0` because both stringify to `"0"`.
 *
 * Integer-like keys are enumerated in numeric order by JavaScript. Every
 * other string key stays in first-seen order.
 *
 * @returns A null-prototype record of counts, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `by` is not a property key or a function.
 */
export function countBy<Item>(
    countByArguments: CountByArgumentsType<Item>,
): Record<string, number> | undefined;
export function countBy(
    countByArguments: unknown,
): Record<string, number> | undefined;
export function countBy(
    countByArguments: unknown,
): Record<string, number> | undefined {
    const resolved =
        readArgumentRecord<CountByArgumentsType<unknown>>(countByArguments);
    if (resolved === undefined) return undefined;

    assertIteratee({ functionName: "countBy", name: "by", value: resolved.by });
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    const read = resolveIteratee(resolved.by as IterateeType<unknown>);
    return countKeys({ array, read });
}

/**
 * Counts stringified keys.
 *
 * @returns Counts in first-seen order, aside from integer-like keys.
 */
function countKeys<Item>({
    array,
    read,
}: {
    array: readonly Item[];
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
}): Record<string, number> {
    const counts = new Map<string, number>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const key = stringKey(read(item, index, array));
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const result = Object.create(null) as Record<string, number>;
    for (const [key, count] of counts) {
        assignOwnProperty({ target: result, key, value: count });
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
