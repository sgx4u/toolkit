import { setPath } from "../set-path/set-path.js";
import { readPath } from "../utils/read-path.util.js";
import type { UpdatePathArgumentsType } from "./update-path.type.js";

/**
 * Returns a copy of an object with the value at a path replaced by what a function returns.
 *
 * The function gets `undefined` for a missing path. The write follows the rules of `setPath`, so the
 * input comes back unchanged for a path it cannot write. The function is called even then.
 *
 * @example
 * updatePath({ object: { a: { n: 1 } }, path: "a.n", update: (n: number = 0) => n + 1 });
 * // { a: { n: 2 } }
 *
 * @see {@link setPath}
 */
export function updatePath<Source extends object, Value = unknown>({
    object,
    path,
    update,
}: UpdatePathArgumentsType<Source, Value>): Source {
    const current = readPath(object, path).value as Value | undefined;

    return setPath({ object, path, value: update(current) });
}
