import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import { writeInCopy } from "../utils/write-path.util.js";
import type { ApplyPathUpdatesArgumentsType } from "./apply-path-updates.type.js";

/**
 * Returns a copy of an object with several values written at their paths.
 *
 * The writes happen in key order and each follows the rules of `setPath`, so one that cannot be
 * written is skipped, such as one through `__proto__`. A class instance given as `object` comes
 * back unchanged.
 *
 * @example
 * applyPathUpdates({ object: { a: 1 }, updates: { "b.c": 2, a: 3 } });
 * // { a: 3, b: { c: 2 } }
 *
 * @see {@link setPath}
 */
export function applyPathUpdates<Source extends object>({
    object,
    updates,
}: ApplyPathUpdatesArgumentsType<Source>): Source {
    const owned = new WeakSet<object>();
    let result: unknown = object;
    for (const [path, value] of Object.entries(updates)) {
        const segments = parseObjectPath(path);
        result = writeInCopy({ target: result, segments, value, owned });
    }

    return result as Source;
}
