import type { PredicateType } from "../types/predicate.type.js";

/**
 * Combines predicates into one that is `true` when no predicate is `true`.
 *
 * The predicates run in list order, and the run stops at the first one that
 * returns `true`, so later predicates are not called. With an empty list the
 * returned predicate is always `true`. The list is read each time the returned
 * predicate is called, and it is not changed. An error thrown by a predicate
 * reaches the caller of the returned predicate.
 *
 * @example
 * const isInRange = nonePass([
 *     (value: number) => value < 0,
 *     (value: number) => value > 10,
 * ]);
 * isInRange(5) // true
 * isInRange(20) // false
 * nonePass([])("anything") // true
 * @see {@link allPass} Is `true` when every predicate is `true`.
 * @see {@link anyPass} Is `true` when at least one predicate is `true`.
 * @see {@link exactlyOnePass} Is `true` when exactly one predicate is `true`.
 */
export function nonePass<Value>(
    predicates: readonly PredicateType<Value>[],
): PredicateType<Value> {
    return (value) => !predicates.some((predicate) => predicate(value));
}
