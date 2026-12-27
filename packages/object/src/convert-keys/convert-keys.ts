import { copyLevels } from "../utils/copy-levels.util.js";
import { emptyLike } from "../utils/empty-like.util.js";
import { readOwn } from "../utils/read-own.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import type { ConvertKeysArgumentsType } from "./convert-keys.type.js";

/**
 * Copies an object with every key passed through a function, for example to change its case.
 *
 * When two keys convert to the same name, the later one wins. Values that are not plain objects or
 * arrays are not copied, and neither is anything below 500 levels of nesting. The type parameter
 * says what you expect to get; it is not checked.
 *
 * @example
 * convertKeys({ object: { a: { b: 1 } }, convert: (key) => key.toUpperCase(), deep: true });
 * // { A: { B: 1 } }
 *
 * @see {@link mapKeys}
 * @see {@link renameKeys}
 */
export function convertKeys<Result = Record<string, unknown>>({
    object,
    convert,
    deep = false,
}: ConvertKeysArgumentsType): Result {
    return copyLevels({
        root: readOwn(object),
        toEmpty: emptyLike,
        fill: (node, target, copy) => {
            const isList = Array.isArray(node);
            for (const [key, value] of Object.entries(node)) {
                defineKey(
                    target,
                    isList ? key : convert(key),
                    deep ? copy(value) : value,
                );
            }
        },
    }) as Result;
}
