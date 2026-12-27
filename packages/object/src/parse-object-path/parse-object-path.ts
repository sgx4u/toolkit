import type {
    ObjectPathType,
    PathSegmentType,
} from "../types/object-path.type.js";

/**
 * Splits a path such as `"a.b[0].c"` into its segments.
 *
 * Dots and brackets separate segments. A whole number in brackets becomes a number, which names an
 * array item; `0` after a dot stays text, which reads an array item too but creates an object. Extra
 * separators are ignored, so empty text gives `[]`. A list of segments is returned as a copy.
 *
 * @example
 * parseObjectPath("a.b[0].c");
 * // ["a", "b", 0, "c"]
 *
 * @see {@link formatObjectPath}
 */
export function parseObjectPath(path: ObjectPathType): PathSegmentType[] {
    if (typeof path !== "string") return [...path];

    return [...path.matchAll(/\[(\d{1,15})\]|[^.[\]]+/g)].map(
        ([text, index]) => (index === undefined ? text : Number(index)),
    );
}
