import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import { removeInCopy } from "../utils/write-path.util.js";
import type { UnsetPathArgumentsType } from "./unset-path.type.js";

/**
 * Returns a copy of an object without the value at a path.
 *
 * An array item, also an empty slot, is removed and the later items move down. The input comes back
 * unchanged when the path is missing or empty, goes into a value that is not a plain object or
 * array, holds `__proto__`, is longer than 500 segments, or names the `length` or another named
 * property of an array. A class instance given as `object` comes back unchanged.
 *
 * @example
 * unsetPath({ object: { a: { b: 1, c: 2 } }, path: "a.b" });
 * // { a: { c: 2 } }
 *
 * @see {@link setPath}
 * @see {@link omitPaths}
 */
export function unsetPath<Source extends object>({
    object,
    path,
}: UnsetPathArgumentsType<Source>): Source {
    return removeInCopy({
        target: object,
        segments: parseObjectPath(path),
        owned: new WeakSet(),
    }) as Source;
}
