import type { PathSegmentType } from "../types/object-path.type.js";

/**
 * Returns the path segment of a key: a number for an array item, and the key itself for an object
 * or for a named property of an array, such as the `index` of a regular expression match.
 *
 * @example
 * toSegment(["a"], "0");
 * // 0
 */
export function toSegment(holder: object, key: string): PathSegmentType {
    const index = Number(key);

    return Array.isArray(holder) && !Number.isNaN(index) ? index : key;
}
