import type { GetModeArgumentsType } from "./get-mode.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { assertIteratee, resolveIteratee } from "../utils/iteratee.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns every item whose frequency is maximal, in first-seen order.
 *
 * Comparison is SameValueZero. When every item appears once, every item is
 * a mode. When `by` is set, frequency is of the key and each mode is the
 * first item of that key. Numbers are not required.
 *
 * An empty array returns `undefined`. A value that is not an arguments object,
 * or whose `array` is not an array, returns `undefined`.
 *
 * A bare array is the same as `{ array }`.
 *
 * An invalid `by` throws `TypeError` before the array is checked.
 *
 * @returns The modal items, or `undefined` when there is nothing to count.
 * @throws {@link TypeError} When `by` is set and is not an iteratee.
 */
export function getMode<Item>(array: readonly Item[]): Item[] | undefined;
export function getMode<Item>(
    getModeArguments: GetModeArgumentsType<Item>,
): Item[] | undefined;
export function getMode(input: unknown): unknown[] | undefined;
export function getMode(input: unknown): unknown[] | undefined {
    const getModeArguments =
        readArrayArguments<GetModeArgumentsType<unknown>>(input);
    if (getModeArguments === undefined) return undefined;

    if (getModeArguments.by !== undefined) {
        assertIteratee({
            functionName: "getMode",
            name: "by",
            value: getModeArguments.by,
        });
    }

    const array = readArray(getModeArguments.array);
    if (array === undefined) return undefined;

    if (array.length === 0) return undefined;

    const groups = groupItems({ array, by: getModeArguments.by });
    let highest = 0;
    for (const group of groups) {
        if (group.count > highest) {
            highest = group.count;
        }
    }

    const modes: unknown[] = [];
    for (const group of groups) {
        if (group.count === highest) {
            modes.push(group.item);
        }
    }

    return modes;
}

type FrequencyGroupType = {
    item: unknown;
    count: number;
};

/**
 * @param by - An optional iteratee. Already checked when present.
 * @returns First-seen groups and their counts.
 */
function groupItems({
    array,
    by,
}: {
    array: readonly unknown[];
    by: IterateeType<unknown> | undefined;
}): FrequencyGroupType[] {
    const read = by === undefined ? undefined : resolveIteratee(by);
    const groups: FrequencyGroupType[] = [];
    const indexByKey = new Map<unknown, number>();
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as unknown;
        const key = read === undefined ? item : read(item, index, array);
        const existing = indexByKey.get(key);
        if (existing === undefined) {
            indexByKey.set(key, groups.length);
            groups.push({ item, count: 1 });
            continue;
        }

        const group = groups[existing] as FrequencyGroupType;
        group.count += 1;
    }

    return groups;
}
