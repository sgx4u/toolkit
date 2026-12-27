import type { FindKeyArgumentsType } from "./find-key.type.js";

/**
 * Returns the first key whose entry the predicate accepts.
 *
 * Own string keys are tried in key order. Returns `undefined` when none is accepted.
 *
 * @example
 * findKey({ object: { a: 1, b: 2 }, predicate: (value) => value === 2 });
 * // "b"
 *
 * @see {@link findPath}
 */
export function findKey<Source extends object>({
    object,
    predicate,
}: FindKeyArgumentsType<Source>): string | undefined {
    return Object.entries(object).find(([key, value]) =>
        predicate(value, key),
    )?.[0];
}
