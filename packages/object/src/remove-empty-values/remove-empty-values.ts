import { isEmptyObject } from "../is-empty-object/is-empty-object.js";
import type { PrunedValueType } from "../types/pruned-value.type.js";
import { copyLevels } from "../utils/copy-levels.util.js";
import { isContainer } from "../utils/is-container.util.js";
import { readOwn } from "../utils/read-own.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import type { RemoveEmptyValuesArgumentsType } from "./remove-empty-values.type.js";

/**
 * Copies an object without the keys that hold `undefined`, `null`, `""`, `[]` or `{}`.
 *
 * `0`, `false` and `NaN` are kept. With `deep`, empty items also leave nested arrays, a container
 * that ends up empty is removed too, and an object met twice is copied once, so a value that contains
 * itself points to its copy. The items after a removed one move down, although the type of a tuple
 * keeps their positions. Named properties of an array are left out. Without `deep`, the values that
 * stay are not copied. A class instance given as `object` is read by its own properties, so the
 * result is a plain object; one nested inside stays as it is. Nothing below 500 levels is cleaned.
 *
 * @example
 * removeEmptyValues({ object: { a: "", b: 0, c: { d: null } }, deep: true });
 * // { b: 0 }
 *
 * @see {@link omitBy}
 */
export function removeEmptyValues<Source extends object>(
    options: RemoveEmptyValuesArgumentsType<Source> & { deep?: false },
): Partial<Source>;
export function removeEmptyValues<Source extends object>(
    options: RemoveEmptyValuesArgumentsType<Source>,
): PrunedValueType<Source>;
export function removeEmptyValues<Source extends object>({
    object,
    deep = false,
}: RemoveEmptyValuesArgumentsType<Source>): object {
    const root = readOwn(object);
    const emptied = deep ? findEmptied(root) : undefined;

    return copyLevels({
        root,
        toEmpty: toEmptyCopy,
        fill: (node, target, copy) => {
            for (const [key, value] of listEntries(node)) {
                if (isEmpty(value) || emptied?.has(value)) continue;

                const cleaned = deep ? copy(value) : value;
                if (Array.isArray(target)) target.push(cleaned);
                else defineKey(target, key, cleaned);
            }
        },
    }) as object;
}

/** Finds the objects and arrays that hold nothing once their empty values are gone. */
function findEmptied(root: object): ReadonlySet<unknown> {
    type RecordType = { node: object; holders: RecordType[]; count: number };
    const emptied: RecordType[] = [];
    // Each object gets a record in place of a copy, with the number of values it keeps.
    copyLevels({
        root,
        toEmpty: (node): RecordType | undefined =>
            isContainer(node) ? { node, holders: [], count: 0 } : undefined,
        fill: (node, target, toRecord) => {
            const record = target as RecordType;
            for (const [, value] of listEntries(node)) {
                if (isEmpty(value)) continue;

                record.count += 1;
                const inside = toRecord(value);
                if (isContainer(value) && inside !== value) {
                    (inside as RecordType).holders.push(record);
                }
            }

            if (record.count === 0) emptied.push(record);
        },
    });

    // An object that loses its last value is added while the loop runs.
    for (const { holders } of emptied) {
        for (const holder of holders) {
            holder.count -= 1;
            if (holder.count === 0) emptied.push(holder);
        }
    }

    return new Set(emptied.map(({ node }) => node));
}

/** Returns an empty array or object for one that is cleaned, and nothing for any other object. */
function toEmptyCopy(node: object): object | undefined {
    if (!isContainer(node)) return undefined;

    return Array.isArray(node) ? [] : {};
}

/** Lists the items of an array, without its named properties, or the entries of an object. */
function listEntries(node: object): Iterable<[string | number, unknown]> {
    return Array.isArray(node) ? node.entries() : Object.entries(node);
}

/** Says whether a value counts as empty. */
function isEmpty(value: unknown): boolean {
    if (value === undefined || value === null || value === "") return true;
    if (Array.isArray(value)) return value.length === 0;

    return isEmptyObject(value);
}
