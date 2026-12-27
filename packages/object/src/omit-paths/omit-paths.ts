import { parseObjectPath } from "../parse-object-path/parse-object-path.js";
import type { PickPathsArgumentsType } from "../pick-paths/pick-paths.type.js";
import type { PrunedValueType } from "../types/pruned-value.type.js";
import type { PathSegmentType } from "../types/object-path.type.js";
import { readOwn } from "../utils/read-own.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import { canRemove } from "../utils/write-path.util.js";

/** The keys to leave out below one value: `true` for a key itself, else what to leave out in it. */
type RemovalsType = Map<string, RemovalsType | true>;

/**
 * Copies an object without the listed paths.
 *
 * Array indexes mean positions in the input, so removing `"list[0]"` and `"list[1]"` removes the
 * first two items. A path that `unsetPath` cannot remove is ignored, such as one into a nested class
 * instance; `maskValues` hides secrets there too. Only the objects and arrays along the removed
 * paths are copied, so when nothing is removed the input itself comes back. A class instance given
 * as `object` is read by its own properties, so the result is a plain object without its methods.
 *
 * @example
 * omitPaths({ object: { user: { name: "Ann", key: "x" } }, paths: ["user.key"] });
 * // { user: { name: "Ann" } }
 *
 * @see {@link pickPaths}
 * @see {@link unsetPath}
 * @see {@link maskValues}
 */
export function omitPaths<Source extends object>({
    object,
    paths,
}: PickPathsArgumentsType<Source>): PrunedValueType<Source> {
    const source: object = readOwn(object);
    const removals: RemovalsType = new Map();
    for (const path of paths) {
        const segments = parseObjectPath(path);
        if (canRemove(source, segments)) addRemoval(removals, segments);
    }

    const result = removals.size === 0 ? source : copyWithout(source, removals);

    return result as PrunedValueType<Source>;
}

/** Adds one path to the tree of removals. A removed value hides the paths inside it. */
function addRemoval(
    removals: RemovalsType,
    segments: readonly PathSegmentType[],
): void {
    let level = removals;
    for (const segment of segments.slice(0, -1)) {
        const next = level.get(String(segment)) ?? new Map();
        if (next === true) return;

        level.set(String(segment), next);
        level = next;
    }

    level.set(String(segments[segments.length - 1]), true);
}

/** Copies one plain object or array without what `removals` names, in one pass. */
function copyWithout(node: object, removals: RemovalsType): object {
    const keep = (value: unknown, below: RemovalsType | undefined): unknown =>
        below === undefined ? value : copyWithout(value as object, below);

    if (Array.isArray(node)) {
        const items: unknown[] = [];
        let length = 0;
        for (let index = 0; index < node.length; index += 1) {
            const removal = removals.get(String(index));
            if (removal === true) continue;

            if (index in node) items[length] = keep(node[index], removal);
            length += 1;
        }

        items.length = length;
        return items;
    }

    const copy: Record<string, unknown> = { ...node };
    for (const [key, removal] of removals) {
        if (removal === true) Reflect.deleteProperty(copy, key);
        else defineKey(copy, key, keep(copy[key], removal));
    }

    return copy;
}
