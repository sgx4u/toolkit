import { readPath } from "../utils/read-path.util.js";
import type { HasPathArgumentsType } from "./has-path.type.js";

/**
 * Says whether a path exists, even when it holds `undefined`.
 *
 * Only own properties are followed. An empty path gives `false`.
 *
 * @example
 * hasPath({ object: { a: { b: undefined } }, path: "a.b" });
 * // true
 *
 * @see {@link getPath}
 */
export function hasPath({ object, path }: HasPathArgumentsType): boolean {
    return readPath(object, path).found;
}
