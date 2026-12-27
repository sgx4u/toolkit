import { isContainer } from "./is-container.util.js";

/**
 * Returns an empty array of the same length for an array, an empty object for a plain object, and
 * `undefined` for any other object.
 *
 * @example
 * emptyLike({ a: 1 });
 * // {}
 */
export function emptyLike(node: object): object | undefined {
    if (!isContainer(node)) return undefined;

    return Array.isArray(node) ? new Array<unknown>(node.length) : {};
}
