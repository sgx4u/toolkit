import type { KeyedCopyType } from "../types/keyed-copy.type.js";
import type { PrunedValueType } from "../types/pruned-value.type.js";
import { copyLevels } from "../utils/copy-levels.util.js";
import { emptyLike } from "../utils/empty-like.util.js";
import { readOwn } from "../utils/read-own.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import type {
    OmitByArgumentsType,
    OmitByDeepArgumentsType,
    OmitByShallowArgumentsType,
} from "./omit-by.type.js";

/**
 * Copies an object without the entries that the predicate accepts.
 *
 * The predicate is called for each own string key, in key order. By default only the top level is
 * read and the values are not copied, so an array given as `object` gives a plain object keyed by
 * index. With `deep`, it also reads nested plain objects, including the ones inside arrays, and
 * array items are never removed, so indexes stay. An object left empty stays. An object met twice
 * is copied once, so a value that contains itself points to its copy, and nothing below 500 levels
 * is changed. A class instance given as `object` is read by its own properties.
 *
 * @example
 * omitBy({ object: { a: 1, b: 2 }, predicate: (value) => value > 1 });
 * // { a: 1 }
 *
 * @example
 * omitBy({
 *     object: { id: 1, items: [{ __typename: "Item", note: null }] },
 *     predicate: (_value, key) => key === "__typename",
 *     deep: true,
 * });
 * // { id: 1, items: [{ note: null }] }
 *
 * @see {@link pickBy}
 * @see {@link omit}
 * @see {@link removeEmptyValues}
 */
export function omitBy<Source extends object>(
    options: OmitByShallowArgumentsType<Source>,
): KeyedCopyType<Source, Partial<Source>>;
export function omitBy<Source extends object>(
    options: OmitByDeepArgumentsType<Source> & { deep: true },
): PrunedValueType<Source>;
export function omitBy<Source extends object>(
    options: OmitByDeepArgumentsType<Source>,
): PrunedValueType<Source> | KeyedCopyType<Source, never>;
export function omitBy<Source extends object>(
    options: OmitByArgumentsType<Source>,
): PrunedValueType<Source> | KeyedCopyType<Source, never>;
export function omitBy<Source extends object>({
    object,
    predicate,
    deep = false,
}: OmitByArgumentsType<Source>): object {
    const test = predicate as (value: unknown, key: string) => boolean;
    if (!deep) {
        return Object.fromEntries(
            Object.entries(object).filter(([key, value]) => !test(value, key)),
        );
    }

    return copyLevels({
        root: readOwn(object),
        toEmpty: emptyLike,
        fill: (node, target, copy) => {
            const isList = Array.isArray(node);
            for (const [key, value] of Object.entries(node)) {
                if (isList || !test(value, key)) {
                    defineKey(target, key, copy(value));
                }
            }
        },
    }) as object;
}
