import type { IsEqualArgumentsType } from "../is-equal/is-equal.type.js";
import { isEqual } from "../is-equal/is-equal.js";
import { isPlainObject } from "../is-plain-object/is-plain-object.js";
import type { ObjectChangeType } from "../types/object-change.type.js";
import type { PathSegmentType } from "../types/object-path.type.js";
import { planWalk } from "../utils/walk-plan.util.js";

/** Two values of one kind that are compared key by key. */
type PairType = {
    before: Record<PathSegmentType, unknown>;
    after: Record<PathSegmentType, unknown>;
};

/**
 * Lists what changes `first` into `second`.
 *
 * Two plain objects or two arrays are compared key by key and index by index; any other pair that
 * `isEqual` finds different is one change. An empty array slot reads as `undefined`, and other
 * properties of an array are ignored. Removed array items are listed from the last one, so the list
 * can be applied in order. Equal values give `[]`. Two objects held by two keys are compared at
 * both places, so a change in objects shared at many levels is listed once for every path to it.
 * Two objects that are part of a loop, or on a way longer than 500 levels, are compared only once,
 * so their changes are listed at one path, the shortest unless a shared object on that path is met
 * earlier. Data nested deeper than 500 levels is not
 * compared; each link of a chain, such as a long linked list, is one level. The values in the list
 * are not copied. Symbol keys are ignored. Class instances are compared as `isEqual` does, so two
 * that it finds different give one change.
 *
 * @example
 * diffObjects({ first: { a: 1, b: 2 }, second: { a: 3 } });
 * // [{ path: ["a"], kind: "changed", before: 1, after: 3 }, { path: ["b"], kind: "removed", before: 2 }]
 *
 * @see {@link applyObjectPatch}
 * @see {@link revertObjectPatch}
 */
export function diffObjects({
    first,
    second,
}: IsEqualArgumentsType): ObjectChangeType[] {
    const changes: ObjectChangeType[] = [];
    const pairs = new Map<unknown, Map<unknown, PairType>>();
    const root = toPair(first, second);
    // A pair without a change is not compared again.
    const unchanged = new Set<PairType>();
    const plan = root && planWalk(root, listPairs);
    compare(first, second, []);

    return changes;

    /** Adds the changes between two values found at `path`, which is inside the pair `holder`. */
    function compare(
        before: unknown,
        after: unknown,
        path: PathSegmentType[],
        holder?: PairType,
    ): void {
        const pair = toPair(before, after);
        if (pair === undefined) {
            if (!isEqual({ first: before, second: after })) {
                changes.push({ path, kind: "changed", before, after });
            }

            return;
        }

        if (unchanged.has(pair) || !plan!.enter(pair, holder)) return;

        const count = changes.length;
        const removed: ObjectChangeType[] = [];
        for (const key of toKeys(pair.before)) {
            const left = pair.before[key];
            const right = pair.after[key];
            if (!hasKey(pair.after, key)) {
                removed.push({
                    path: [...path, key],
                    kind: "removed",
                    before: left,
                });
            } else if (!Object.is(left, right)) {
                compare(left, right, [...path, key], pair);
            }
        }

        // One push per change: spreading a long list into `push` overflows the call stack.
        for (const change of Array.isArray(before)
            ? removed.reverse()
            : removed) {
            changes.push(change);
        }

        for (const key of toKeys(pair.after)) {
            if (hasKey(pair.before, key)) continue;

            changes.push({
                path: [...path, key],
                kind: "added",
                after: pair.after[key],
            });
        }

        if (changes.length === count) unchanged.add(pair);
    }

    /** Lists the pairs directly inside one that can differ. */
    function listPairs({ before, after }: PairType): PairType[] {
        const inside: PairType[] = [];
        for (const key of toKeys(before)) {
            if (!hasKey(after, key) || Object.is(before[key], after[key])) {
                continue;
            }

            const pair = toPair(before[key], after[key]);
            if (pair !== undefined) inside.push(pair);
        }

        return inside;
    }

    /**
     * Returns two arrays or two plain objects as a pair, the same one each time, and nothing for
     * other values.
     */
    function toPair(before: unknown, after: unknown): PairType | undefined {
        const isList = Array.isArray(before) && Array.isArray(after);
        if (!isList && !(isPlainObject(before) && isPlainObject(after))) {
            return undefined;
        }

        const known = pairs.get(before) ?? new Map<unknown, PairType>();
        const pair = known.get(after) ?? ({ before, after } as PairType);
        pairs.set(before, known.set(after, pair));

        return pair;
    }

    /** Returns every index of an array, empty slots too, or else the keys of an object. */
    function toKeys(value: object): PathSegmentType[] {
        return Array.isArray(value) ? [...value.keys()] : Object.keys(value);
    }

    /** Says whether `toKeys` lists a key. */
    function hasKey(value: object, key: PathSegmentType): boolean {
        return Array.isArray(value)
            ? Number(key) < value.length
            : Object.hasOwn(value, key);
    }
}
