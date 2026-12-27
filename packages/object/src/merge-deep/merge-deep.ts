import { maxDepth } from "../constants/limit.constant.js";
import { isPlainObject } from "../is-plain-object/is-plain-object.js";
import { isContainer } from "../utils/is-container.util.js";
import { readOwn } from "../utils/read-own.util.js";
import { defineKey, isUnsafeKey } from "../utils/safe-key.util.js";
import { toSegment } from "../utils/to-segment.util.js";
import type {
    ArrayMergeType,
    MergeDeepArgumentsType,
} from "./merge-deep.type.js";

/** The merge of one object or array into its copy. */
type MergeType = {
    target: Record<string, unknown>;
    second: object;
    /** The merge that holds this one. */
    holder: MergeType | undefined;
    depth: number;
};

/**
 * Merges objects into one, following nested plain objects.
 *
 * An `undefined` value does not replace an earlier one. Plain objects and arrays in the result are
 * copies, and an object merged twice into the same value is one copy. Every other value, such as a
 * `Date` or a `Map`, is taken as it is. An item of `objects` that is itself a class instance is
 * read by its own properties, so its methods are not in the result. A `__proto__` key is skipped.
 * An empty list gives `{}`. Below 500 levels of nesting the later value is taken by reference and
 * not merged.
 *
 * @example
 * mergeDeep({ objects: [{ a: { b: 1 }, list: [1] }, { a: { c: 2 }, list: [2] }] });
 * // { a: { b: 1, c: 2 }, list: [2] }
 *
 * @see {@link defaultsDeep}
 */
export function mergeDeep<Result = Record<string, unknown>>({
    objects,
    arrays = "replace",
}: MergeDeepArgumentsType): Result {
    // The copies made here are written into again, so the result is not copied for each object.
    let owned = new WeakSet<object>();

    return objects.reduce<unknown>((merged, object) => {
        const { result, hasShared } = mergeTwo({
            first: merged,
            second: readOwn(object),
            arrays,
            owned,
        });
        // A copy held in two places must not be written into again.
        if (hasShared) owned = new WeakSet();

        return result;
    }, {}) as Result;
}

/**
 * Returns `second` merged over `first`, without changing either, and whether a copy is held in two
 * places. It goes level by level for the reason `copyLevels` gives.
 */
function mergeTwo({
    first,
    second,
    arrays,
    owned,
}: {
    first: unknown;
    second: object;
    arrays: ArrayMergeType;
    owned: WeakSet<object>;
}): { result: unknown; hasShared: boolean } {
    // The copies by the value merged into and the value merged.
    const copies = new Map<unknown, Map<unknown, object>>();
    const merges: MergeType[] = [];
    let hasShared = false;
    const result = merge(first, second, undefined);
    // The loop also fills the copies that are added while it runs.
    for (const step of merges) fill(step);

    return { result, hasShared };

    /** Returns the merge of two values. The copy of an object is filled when its level has its turn. */
    function merge(
        current: unknown,
        value: unknown,
        holder: MergeType | undefined,
    ): unknown {
        if (!isContainer(value)) return value;

        const isList = Array.isArray(value);
        const base = (isList ? Array.isArray(current) : isPlainObject(current))
            ? (current as object)
            : undefined;
        const known = findOpen(value, holder) ?? copies.get(base)?.get(value);
        if (known !== undefined) {
            hasShared = true;
            return known;
        }

        const depth = holder === undefined ? 0 : holder.depth + 1;
        if (depth >= maxDepth) return value;

        const kept = isList && arrays === "replace" ? undefined : base;
        const copyBase = (): object => {
            if (!isList) return { ...kept };
            if (kept !== undefined) return (kept as unknown[]).slice();

            // The length keeps empty slots at the end, but "concat" adds after the items there are.
            return arrays === "concat" ? [] : new Array(value.length);
        };
        const target = kept && owned.has(kept) ? kept : copyBase();
        owned.add(target);
        copies.set(base, (copies.get(base) ?? new Map()).set(value, target));
        merges.push({
            target: target as Record<string, unknown>,
            second: value,
            holder,
            depth,
        });

        return target;
    }

    /** Writes the values of one object over those in its copy. */
    function fill(step: MergeType): void {
        const { target } = step;
        const offset =
            Array.isArray(target) && arrays === "concat" ? target.length : 0;
        for (const [key, value] of Object.entries(step.second)) {
            if (isUnsafeKey(key)) continue;

            const segment = toSegment(step.second, key);
            const targetKey =
                offset > 0 && typeof segment === "number"
                    ? String(offset + segment)
                    : key;
            const current = Object.hasOwn(target, targetKey)
                ? target[targetKey]
                : undefined;
            if (value === undefined && current !== undefined) continue;

            defineKey(target, targetKey, merge(current, value, step));
        }
    }
}

/** Finds the copy of a value whose own merge holds the current one, so a loop points to its copy. */
function findOpen(
    value: object,
    holder: MergeType | undefined,
): object | undefined {
    let step = holder;
    while (step !== undefined && step.second !== value) step = step.holder;

    return step?.target;
}
