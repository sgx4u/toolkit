import { copyLevels } from "../utils/copy-levels.util.js";
import { emptyLike } from "../utils/empty-like.util.js";
import { readOwn } from "../utils/read-own.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import type { SortKeysArgumentsType } from "./sort-keys.type.js";

/**
 * Copies an object with its keys in ascending order.
 *
 * Keys are compared by their UTF-16 code units. Array items keep their order, and JavaScript always
 * lists number-like keys first. Nothing below 500 levels of nesting is sorted. A class instance
 * given as `object` becomes a plain object without its methods.
 *
 * @example
 * Object.keys(sortKeys({ object: { b: 2, a: 1 } }));
 * // ["a", "b"]
 */
export function sortKeys<Source extends object>({
    object,
    deep = false,
}: SortKeysArgumentsType<Source>): Source {
    return copyLevels({
        root: readOwn(object),
        toEmpty: emptyLike,
        fill: (node, target, copy) => {
            const keys = Object.keys(node);
            if (!Array.isArray(node)) keys.sort();
            for (const key of keys) {
                const value = (node as Record<string, unknown>)[key];
                defineKey(target, key, deep ? copy(value) : value);
            }
        },
    }) as Source;
}
