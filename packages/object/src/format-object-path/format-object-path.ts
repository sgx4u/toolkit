import type { PathSegmentType } from "../types/object-path.type.js";

/**
 * Writes path segments as text, with numbers in brackets.
 *
 * A string segment is written as it is, so one that is empty or holds `.`, `[` or `]` does not parse
 * back to the same segment.
 *
 * @example
 * formatObjectPath(["a", "b", 0, "c"]);
 * // "a.b[0].c"
 *
 * @see {@link parseObjectPath}
 */
export function formatObjectPath(segments: readonly PathSegmentType[]): string {
    return segments
        .map((segment, index) => {
            if (typeof segment === "number") return `[${segment}]`;

            return index === 0 ? segment : `.${segment}`;
        })
        .join("");
}
