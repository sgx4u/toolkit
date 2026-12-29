import { formatObjectPath } from "../format-object-path/format-object-path.js";
import { walkValues } from "../utils/walk.util.js";
import type { FindPathArgumentsType } from "./find-path.type.js";

/**
 * Returns the path of the first nested value the predicate accepts.
 *
 * Values are tried in the order `walkObject` visits them, to 500 levels. Returns `undefined` when
 * none is accepted. A key that is empty or itself holds a dot or a bracket, such as `"example.com"`, cannot
 * be read back from the text; use `walkObject`, which gives the path as a list. A class instance
 * given as `object` is read by its own properties.
 *
 * @example
 * findPath({ object: { a: [{ id: 7 }] }, predicate: (value) => value === 7 });
 * // "a[0].id"
 *
 * @see {@link findValue}
 * @see {@link findKey}
 * @see {@link walkObject}
 */
export function findPath({
    object,
    predicate,
}: FindPathArgumentsType): string | undefined {
    let found: string | undefined;
    walkValues(object, (value, path) => {
        if (!predicate(value, path)) return false;

        found = formatObjectPath(path);

        return true;
    });

    return found;
}
