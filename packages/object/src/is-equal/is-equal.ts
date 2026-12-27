import { maxDepth } from "../constants/limit.constant.js";
import { isPlainObject } from "../is-plain-object/is-plain-object.js";
import { addPair } from "../utils/add-pair.util.js";
import type { IsEqualArgumentsType } from "./is-equal.type.js";

/**
 * Says whether two values hold the same data.
 *
 * Primitives are compared like `Object.is`, so `NaN` equals `NaN`. Plain objects, arrays, `Date`,
 * `RegExp`, `Map`, `Set` and typed arrays are compared by content, including ones that contain
 * themselves, and so are two instances of one subclass of these. An empty array slot reads as
 * `undefined`. Map keys are matched by identity. Symbol keys are ignored. Functions, class
 * instances and every other object equal only themselves. Data nested deeper than 500 levels gives
 * `false`; each link of a chain, such as a long linked list, is one level. Two sets of objects are
 * compared quickly when equal members come in the same order; otherwise the time can grow with the
 * square of their size.
 *
 * @example
 * isEqual({ first: { a: [1, NaN] }, second: { a: [1, NaN] } });
 * // true
 *
 * @see {@link isShallowEqual}
 * @see {@link isMatch}
 * @see {@link diffObjects}
 */
export function isEqual({ first, second }: IsEqualArgumentsType): boolean {
    return areEqual(first, second, { pairs: new Map(), added: [] }, 0);
}

/** The pairs of objects taken as equal, in the order they were added. */
type KnownPairsType = {
    pairs: Map<object, Set<object>>;
    added: [object, object][];
};

/** Compares two values, taking a pair that is being or was compared as equal. */
function areEqual(
    first: unknown,
    second: unknown,
    known: KnownPairsType,
    depth: number,
): boolean {
    if (Object.is(first, second)) return true;
    if (
        typeof first !== "object" ||
        typeof second !== "object" ||
        first === null ||
        second === null
    ) {
        return false;
    }

    const count = known.added.length;
    if (!addPair(known.pairs, first, second)) return true;

    known.added.push([first, second]);
    const equal =
        depth < maxDepth &&
        areSameContent(first, second, (left, right) =>
            areEqual(left, right, known, depth + 1),
        );
    // Pairs found equal inside a failed match may have relied on it, such as in a `Set`.
    if (!equal) {
        for (const [left, right] of known.added.splice(count)) {
            known.pairs.get(left)!.delete(right);
        }
    }

    return equal;
}

/** Compares two different objects of one kind by what they hold. */
function areSameContent(
    first: object,
    second: object,
    equals: (left: unknown, right: unknown) => boolean,
): boolean {
    if (Array.isArray(first)) {
        return (
            Array.isArray(second) &&
            first.length === second.length &&
            // `findIndex` visits empty slots, which `every` skips.
            first.findIndex((item, index) => !equals(item, second[index])) ===
                -1
        );
    }

    if (isPlainObject(first)) {
        if (!isPlainObject(second)) return false;

        const keys = Object.keys(first);
        return (
            keys.length === Object.keys(second).length &&
            keys.every(
                (key) =>
                    Object.hasOwn(second, key) &&
                    equals(first[key], second[key]),
            )
        );
    }

    if (Object.getPrototypeOf(first) !== Object.getPrototypeOf(second)) {
        return false;
    }

    if (first instanceof Date) {
        return Object.is(first.getTime(), (second as Date).getTime());
    }

    if (first instanceof RegExp) return String(first) === String(second);
    if (first instanceof Map) {
        const other = second as Map<unknown, unknown>;
        return (
            first.size === other.size &&
            [...first].every(
                ([key, value]) =>
                    other.has(key) && equals(value, other.get(key)),
            )
        );
    }

    if (first instanceof Set) {
        return areSameMembers(first, second as Set<unknown>, equals);
    }

    if (ArrayBuffer.isView(first) && !(first instanceof DataView)) {
        const items = first as Uint8Array;
        const others = second as Uint8Array;
        return (
            items.length === others.length &&
            items.every((item, index) => Object.is(item, others[index]))
        );
    }

    return false;
}

/** Says whether every member of one set has its own equal member in the other. */
function areSameMembers(
    first: Set<unknown>,
    second: Set<unknown>,
    equals: (left: unknown, right: unknown) => boolean,
): boolean {
    if (first.size !== second.size) return false;

    const unmatched = new Set(second);
    const rest = [...first].filter((member) => !unmatched.delete(member));

    return rest.every((member) => {
        for (const candidate of unmatched) {
            if (equals(member, candidate)) return unmatched.delete(candidate);
        }

        return false;
    });
}
