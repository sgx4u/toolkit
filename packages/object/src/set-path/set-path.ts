import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import { writeInCopy } from "../utils/write-path.util.js";
import type { SetPathArgumentsType } from "./set-path.type.js";

/**
 * Returns a copy of an object with a value written at a path.
 *
 * Only the objects and arrays along the path are copied. A missing step, or one that holds a
 * primitive, becomes an array before an index in brackets and an object otherwise. The input comes
 * back unchanged when the path is empty, goes into another kind of object such as a `Date` or a
 * `Map`, holds `__proto__`, is longer than 500 segments, names the `length` or another named property
 * of an array, such as `-1`, or would make an array longer than 100001 items. A class instance given
 * as `object` comes back unchanged.
 *
 * @example
 * setPath({ object: { a: { b: 1 } }, path: "a.c[0]", value: 2 });
 * // { a: { b: 1, c: [2] } }
 *
 * @see {@link updatePath}
 * @see {@link unsetPath}
 * @see {@link applyPathUpdates}
 */
export function setPath<Source extends object>({
    object,
    path,
    value,
}: SetPathArgumentsType<Source>): Source {
    return writeInCopy({
        target: object,
        segments: parseObjectPath(path),
        value,
        owned: new WeakSet(),
    }) as Source;
}
