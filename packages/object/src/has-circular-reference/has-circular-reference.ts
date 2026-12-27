import { isContainer } from "../utils/is-container.util.js";
import { hasLoop } from "../utils/walk-plan.util.js";

/**
 * Says whether a value contains itself.
 *
 * Plain objects, arrays, `Map` and `Set` are searched, to 500 levels, and so are the own properties
 * of a class instance given as `value`. A class instance nested inside is not searched. A value
 * that only appears twice is not circular. The answer is not the same as whether `JSON.stringify`
 * fails: it writes a `Map` as `{}`, and it reads class instances.
 *
 * @example
 * const node: { self?: unknown } = {};
 * node.self = node;
 * hasCircularReference(node);
 * // true
 */
export function hasCircularReference(value: unknown): boolean {
    if (typeof value !== "object" || value === null) return false;

    return hasLoop<object>(value, (node) =>
        listHeld(node).filter(
            (held): held is object => held === value || isSearched(held),
        ),
    );
}

/** Lists what an object holds: the entries of a `Map` or `Set`, or else its own values. */
function listHeld(node: object): unknown[] {
    if (node instanceof Map) return [...node.keys(), ...node.values()];

    return node instanceof Set ? [...node] : Object.values(node);
}

/** Says whether the search goes into a nested value. */
function isSearched(value: unknown): boolean {
    return isContainer(value) || value instanceof Map || value instanceof Set;
}
