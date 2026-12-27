import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import type { ObjectPathType } from "../types/object-path.type.js";

/** Follows a path through own properties, and reports whether every step exists. */
export function readPath(
    object: unknown,
    path: ObjectPathType,
): { found: boolean; value: unknown } {
    const segments = parseObjectPath(path);
    let value = object;
    for (const segment of segments) {
        if (
            typeof value !== "object" ||
            value === null ||
            !Object.hasOwn(value, segment)
        ) {
            return { found: false, value: undefined };
        }

        value = (value as Record<string | number, unknown>)[segment];
    }

    return segments.length === 0
        ? { found: false, value: undefined }
        : { found: true, value };
}
