import type { FindPathArgumentsType } from "../find-path/find-path.type.js";
import { walkValues } from "../utils/walk.util.js";

/**
 * Returns the first nested value the predicate accepts.
 *
 * Values are tried in the order `walkObject` visits them, to 500 levels. Returns `undefined` when
 * none is accepted. A class instance given as `object` is read by its own properties. The type parameter
 * says what you expect to find; it is not checked.
 *
 * @example
 * findValue({ object: { a: [{ id: 7 }] }, predicate: (_value, path) => path.at(-1) === "id" });
 * // 7
 *
 * @see {@link findPath}
 */
export function findValue<Value = unknown>({
    object,
    predicate,
}: FindPathArgumentsType): Value | undefined {
    let found: unknown;
    walkValues(object, (value, path) => {
        if (!predicate(value, path)) return false;

        found = value;

        return true;
    });

    return found as Value | undefined;
}
