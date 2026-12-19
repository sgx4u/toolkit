import type { PredicateType } from "../types/predicate.type.js";

/**
 * Combines predicates into one that is `true` when at least one predicate is
 * `true`.
 *
 * The predicates run in list order, and the run stops at the first one that
 * returns `true`, so later predicates are not called. With an empty list the
 * returned predicate is always `false`. The list is read each time the returned
 * predicate is called, and it is not changed. An error thrown by a predicate
 * reaches the caller of the returned predicate.
 *
 * @example
 * const isOutOfRange = anyPass([
 *     (value: number) => value < 0,
 *     (value: number) => value > 10,
 * ]);
 * isOutOfRange(20) // true
 * isOutOfRange(5) // false
 * anyPass([])("anything") // false
 * @see {@link allPass} Is `true` when every predicate is `true`.
 * @see {@link nonePass} Is `true` when every predicate is `false`.
 * @see {@link exactlyOnePass} Is `true` when exactly one predicate is `true`.
 */
export function anyPass<Value>(
    predicates: readonly PredicateType<Value>[],
): PredicateType<Value> {
    return (value) => predicates.some((predicate) => predicate(value));
}
