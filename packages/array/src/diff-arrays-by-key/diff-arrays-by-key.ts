import type { DiffArraysByKeyArgumentsType } from "./diff-arrays-by-key.type.js";
import type { KeyedArrayDiffType } from "../types/patch.type.js";
import type { EqualsType } from "../types/equals.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { resolveEquals } from "../utils/equality.util.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Compares two arrays by key.
 *
 * Identity is the key, compared with SameValueZero. `equals` decides whether
 * two items that share a key are updated or unchanged. `moved` is the same
 * key and equal values whose index changed. A new key is added. A missing
 * key is removed.
 *
 * The first occurrence of a key is the primary item. A later duplicate on
 * `first` is an extra removal, and a later duplicate on `second` is an extra
 * addition. Extras are interleaved with the other changes in appearance
 * order. A changed value is `updated` only, even when its index also changed.
 *
 * Indexes are the index of the first occurrence of that key on each side.
 * Either side not being an array returns `undefined`. The inputs are not
 * mutated.
 *
 * @returns The keyed diff, or `undefined` when either side is not an array.
 * @throws {@link TypeError} When `key` is not an iteratee, or when `equals` is present and is not a function.
 */
export function diffArraysByKey<Item>(
    diffArraysByKeyArguments: DiffArraysByKeyArgumentsType<Item>,
): KeyedArrayDiffType<Item> | undefined;
export function diffArraysByKey(
    input: unknown,
): KeyedArrayDiffType<unknown> | undefined;
export function diffArraysByKey(
    input: unknown,
): KeyedArrayDiffType<unknown> | undefined {
    const diffArraysByKeyArguments =
        readArgumentRecord<DiffArraysByKeyArgumentsType<unknown>>(input);
    if (diffArraysByKeyArguments === undefined) return undefined;

    assertIteratee({
        functionName: "diffArraysByKey",
        name: "key",
        value: diffArraysByKeyArguments.key,
    });
    const equals = resolveEquals(
        diffArraysByKeyArguments.equals,
        "diffArraysByKey",
    );
    const first = readArray(diffArraysByKeyArguments.first);
    const second = readArray(diffArraysByKeyArguments.second);
    if (first === undefined || second === undefined) return undefined;

    return diffByKey({
        first,
        second,
        key: diffArraysByKeyArguments.key,
        equals,
    });
}

type KeyEntryType = {
    item: unknown;
    key: unknown;
    index: number;
    duplicate: boolean;
};

/**
 * @param key - An iteratee. Already checked.
 */
function diffByKey({
    first,
    second,
    key,
    equals,
}: {
    first: readonly unknown[];
    second: readonly unknown[];
    key: IterateeType<unknown>;
    equals: EqualsType<unknown>;
}): KeyedArrayDiffType<unknown> {
    const firstEntries = readEntries({ array: first, key });
    const secondEntries = readEntries({ array: second, key });
    const firstPrimary = primaryMap(firstEntries);
    const secondPrimary = primaryMap(secondEntries);
    const added: unknown[] = [];
    const updated: Array<{ previous: unknown; next: unknown }> = [];
    const moved: Array<{ item: unknown; from: number; to: number }> = [];
    const unchanged: unknown[] = [];
    for (const entry of secondEntries) {
        if (entry.duplicate) {
            added.push(entry.item);
            continue;
        }

        const previous = firstPrimary.get(entry.key);
        if (previous === undefined) {
            added.push(entry.item);
            continue;
        }

        if (!equals({ left: previous.item, right: entry.item })) {
            updated.push({ previous: previous.item, next: entry.item });
            continue;
        }

        if (previous.index !== entry.index) {
            moved.push({
                item: entry.item,
                from: previous.index,
                to: entry.index,
            });
            continue;
        }

        unchanged.push(entry.item);
    }

    const removed: unknown[] = [];
    for (const entry of firstEntries) {
        if (entry.duplicate || !secondPrimary.has(entry.key)) {
            removed.push(entry.item);
        }
    }

    return { added, removed, updated, moved, unchanged };
}

/**
 * @returns Every item, marked when its key was already seen.
 */
function readEntries({
    array,
    key,
}: {
    array: readonly unknown[];
    key: IterateeType<unknown>;
}): KeyEntryType[] {
    const read = resolveIteratee(key);
    const entries: KeyEntryType[] = [];
    const seenKeys = new Map<unknown, true>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as unknown;
        const itemKey = read(item, index, array);
        const duplicate = seenKeys.has(itemKey);
        if (!duplicate) {
            seenKeys.set(itemKey, true);
        }

        entries.push({ item, key: itemKey, index, duplicate });
    }

    return entries;
}

function primaryMap(
    entries: readonly KeyEntryType[],
): Map<unknown, KeyEntryType> {
    const primary = new Map<unknown, KeyEntryType>();
    for (const entry of entries) {
        if (!entry.duplicate) {
            primary.set(entry.key, entry);
        }
    }

    return primary;
}
