import type { PathSegmentType } from "../types/object-path.type.js";
import { emptyLike } from "../utils/empty-like.util.js";
import { isContainer } from "../utils/is-container.util.js";
import { readOwn } from "../utils/read-own.util.js";
import { defineKey } from "../utils/safe-key.util.js";
import { toSegment } from "../utils/to-segment.util.js";
import { planWalk } from "../utils/walk-plan.util.js";
import { listContainers } from "../utils/walk.util.js";
import type { MapValuesDeepArgumentsType } from "./map-values-deep.type.js";

/**
 * Copies an object or array with every nested value passed through a function.
 *
 * Plain objects and arrays are entered and copied, so the result has the same shape. Every other
 * value, such as text, `null`, a `Date`, a `Map` or a class instance, is a leaf, and the mapper
 * gets it with its path. An object held by two keys is mapped at both places. An object that is
 * part of a loop, or on a way longer than 500 levels, is mapped only once, with its shortest path
 * unless a shared object on that path is met earlier. Every place that holds it gets that copy, so a
 * value that contains itself points to its copy.
 * Plain objects and arrays below 500 levels of nesting are kept as they are. Of `object` itself
 * only the own enumerable properties are read: a class instance gives a plain object, and a `Map`
 * or a `Date` gives `{}` without a call to the mapper. The type parameter says what you expect to
 * get; it is not checked.
 *
 * @example
 * mapValuesDeep({
 *     object: { name: " Ann ", tags: [" a "] },
 *     mapper: (value) => (typeof value === "string" ? value.trim() : value),
 * });
 * // { name: "Ann", tags: ["a"] }
 *
 * @see {@link mapValues}
 * @see {@link evolve}
 * @see {@link walkObject}
 */
export function mapValuesDeep<Result = Record<string, unknown>>({
    object,
    mapper,
}: MapValuesDeepArgumentsType): Result {
    const root = readOwn(object);
    const plan = planWalk(root, listContainers);
    // The copies of objects that are entered at one place and can be met at another one first.
    const copies = new Map<object, object>();

    return copy(root, []) as Result;

    /** Copies one object or array, mapping the leaves inside it. */
    function copy(
        node: object,
        path: PathSegmentType[],
        holder?: object,
    ): object {
        if (!plan.isInReach(node)) return node;

        const isEntered = plan.enter(node, holder);
        const target = copies.get(node) ?? emptyLike(node)!;
        if (plan.isLinked(node)) copies.set(node, target);
        if (!isEntered) return target;

        for (const [key, value] of Object.entries(node)) {
            const childPath = [...path, toSegment(node, key)];
            defineKey(
                target,
                key,
                isContainer(value)
                    ? copy(value, childPath, node)
                    : mapper(value, childPath),
            );
        }

        return target;
    }
}
