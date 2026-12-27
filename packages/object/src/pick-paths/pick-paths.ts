import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import type { PrunedValueType } from "../types/pruned-value.type.js";
import type { PathSegmentType } from "../types/object-path.type.js";
import { readPath } from "../utils/read-path.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import { isUsablePath } from "../utils/write-path.util.js";
import type { PickPathsArgumentsType } from "./pick-paths.type.js";

/**
 * Copies only the listed paths of an object, keeping their nesting.
 *
 * A missing path is left out. An array item keeps its index, so earlier positions can be empty. A
 * path that holds `__proto__` is skipped, and so is one to the `length` of an array or one longer
 * than 500 segments.
 *
 * @decision A path to the `length` of an array adds nothing, not even the array, because an empty
 * array in the result would read as if the source had no items.
 *
 * @example
 * pickPaths({ object: { user: { name: "Ann", key: "x" }, n: 1 }, paths: ["user.name"] });
 * // { user: { name: "Ann" } }
 *
 * @see {@link omitPaths}
 * @see {@link pick}
 */
export function pickPaths<Source extends object>({
    object,
    paths,
}: PickPathsArgumentsType<Source>): PrunedValueType<Source, undefined> {
    const result = createResult(object);
    const created = new WeakSet<object>([result]);
    for (const path of paths) {
        copyPath({
            source: object,
            result,
            segments: parseObjectPath(path),
            created,
        });
    }

    return result as PrunedValueType<Source, undefined>;
}

/** Returns an empty array for an array and an empty object for anything else. */
function createResult(value: unknown): object {
    return Array.isArray(value) ? [] : {};
}

/** Copies one path from `source` into `result`, creating containers shaped like the source ones. */
function copyPath({
    source,
    result,
    segments,
    created,
}: {
    source: object;
    result: object;
    segments: readonly PathSegmentType[];
    created: WeakSet<object>;
}): void {
    if (!isUsablePath(segments)) return;
    if (!readPath(source, segments).found) return;

    const steps = segments.slice(0, -1);
    const parent = steps.length > 0 ? readPath(source, steps).value : source;
    if (Array.isArray(parent) && segments.at(-1) === "length") return;

    let from = source as Record<PathSegmentType, unknown>;
    let into = result as Record<PathSegmentType, unknown>;
    for (const [index, key] of segments.entries()) {
        if (index === segments.length - 1) {
            defineKey(into, key, from[key]);
            return;
        }

        from = from[key] as Record<PathSegmentType, unknown>;
        if (!Object.hasOwn(into, key)) {
            const child = createResult(from);
            created.add(child);
            defineKey(into, key, child);
        }

        into = into[key] as Record<PathSegmentType, unknown>;
        // An earlier path already took this whole value.
        if (!created.has(into)) return;
    }
}
