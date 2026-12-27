import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import { writeInCopy } from "../utils/write-path.util.js";

/**
 * Builds nested objects and arrays from an object keyed by path text.
 *
 * The result is an array when the first segment of the first key is a number. A key that `setPath`
 * could not write, such as one through `__proto__` or to an array index above 100000, is skipped,
 * so a flattened array with more items loses the rest. The type parameter says what you expect to
 * get; it is not checked.
 *
 * @example
 * unflattenObject({ "a.b[0]": 1, "a.b[1]": 2 });
 * // { a: { b: [1, 2] } }
 *
 * @see {@link flattenObject}
 */
export function unflattenObject<Result = Record<string, unknown>>(
    object: object,
): Result {
    const entries = Object.entries(object).map(
        ([path, value]) => [parseObjectPath(path), value] as const,
    );
    const root: object = typeof entries[0]?.[0][0] === "number" ? [] : {};
    const owned = new WeakSet([root]);
    for (const [segments, value] of entries) {
        writeInCopy({ target: root, segments, value, owned });
    }

    return root as Result;
}
