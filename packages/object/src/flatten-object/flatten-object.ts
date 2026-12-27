import { isContainer } from "../utils/is-container.util.js";
import { readOwn } from "../utils/read-own.util.js";
import { toSegment } from "../utils/to-segment.util.js";
import { planWalk } from "../utils/walk-plan.util.js";
import { listContainers } from "../utils/walk.util.js";

/**
 * Turns nested objects and arrays into one object keyed by path text.
 *
 * Empty objects, empty arrays and every other value stay as values, and so is anything below 500
 * levels. An object held by two keys is flattened at both places. An object that is part of a loop,
 * or on a way longer than 500 levels, is flattened only once, at its shortest path unless a shared
 * object on that path is met earlier, and stays as a value elsewhere. A class instance given as `object` is read by its own properties; one nested
 * inside stays as a value. A key that is empty or holds `.`, `[` or `]` is written as it is and
 * does not unflatten back. When two values get the same path text, such as those of `{ "a.b": 1, a:
 * { b: 2 } }`, the later one wins.
 *
 * @example
 * flattenObject({ a: { b: [1, 2] } });
 * // { "a.b[0]": 1, "a.b[1]": 2 }
 *
 * @see {@link unflattenObject}
 */
export function flattenObject(object: object): Record<string, unknown> {
    const entries: [string, unknown][] = [];
    const root = readOwn(object);
    const plan = planWalk(root, listContainers);
    flatten(root, "");

    return Object.fromEntries(entries);

    /** Adds the entries of one value found at `path`, which is inside `holder`. */
    function flatten(node: unknown, path: string, holder?: object): void {
        const children = isContainer(node) ? Object.entries(node) : [];
        if (children.length === 0 || !plan.enter(node as object, holder)) {
            if (holder !== undefined) entries.push([path, node]);
            return;
        }

        // The text grows with the walk, because writing each path from its segments is slow for
        // deep data.
        const separator = holder === undefined ? "" : ".";
        for (const [key, child] of children) {
            const segment = toSegment(node as object, key);
            const step =
                typeof segment === "number"
                    ? `[${segment}]`
                    : `${separator}${segment}`;
            flatten(child, path + step, node as object);
        }
    }
}
