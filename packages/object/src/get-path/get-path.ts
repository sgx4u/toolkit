import { readPath } from "../utils/read-path.util.js";
import type { GetPathArgumentsType } from "./get-path.type.js";

/**
 * Reads the value at a path.
 *
 * Only own properties of objects and arrays are followed, so `"toString"` is missing from `{}` and
 * `"length"` from text. A missing path, an empty path and an `undefined` value give `fallback`. The
 * type parameter says what you expect to find; it is not checked. Without one, it is the type of
 * `fallback`, so write it when that says too little, as in
 * `getPath<string | null>({ object, path, fallback: null })`.
 *
 * @decision The result takes its type from `fallback` when no type parameter is given, so
 * `fallback: 0` gives a number.
 * @decision The result type has no `undefined` when a `fallback` is given, because the fallback also
 * takes the place of a stored `undefined`.
 *
 * @example
 * getPath({ object: { users: [{ name: "Ann" }] }, path: "users[0].name" });
 * // "Ann"
 *
 * @example
 * getPath({ object: {}, path: "a.b", fallback: 0 });
 * // 0
 *
 * @see {@link hasPath}
 * @see {@link setPath}
 * @see {@link matchesCondition}
 */
export function getPath<Value = unknown>(
    options: GetPathArgumentsType<Value> & { fallback: Value },
): Value;
export function getPath<Value = unknown>(
    options: GetPathArgumentsType<Value>,
): Value | undefined;
export function getPath<Value = unknown>({
    object,
    path,
    fallback,
}: GetPathArgumentsType<Value>): Value | undefined {
    const { value } = readPath(object, path);

    return value === undefined ? fallback : (value as Value);
}
