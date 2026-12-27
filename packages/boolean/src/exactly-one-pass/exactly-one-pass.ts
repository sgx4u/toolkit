import type { PredicateType } from "../types/predicate.type.js";

/**
 * Combines predicates into one that is `true` when exactly one predicate is `true`.
 *
 * The predicates run in list order, and the run stops as soon as a second one
 * returns `true`, so later predicates are not called. If no predicate returns
 * `true`, the result is `false`. With an empty list the returned predicate is
 * always `false`. The list is read each time the returned predicate is called,
 * and it is not changed. An error thrown by a predicate reaches the caller of
 * the returned predicate.
 *
 * @example
 * const isOnlyOneSign = exactlyOnePass([
 *     (value: number) => value < 0,
 *     (value: number) => value > 10,
 * ]);
 * isOnlyOneSign(-1) // true
 * isOnlyOneSign(5) // false
 * exactlyOnePass([(value: number) => value > 0, (value: number) => value > 1])(2) // false
 * exactlyOnePass([])("anything") // false
 * @see {@link allPass} Is `true` when every predicate is `true`.
 * @see {@link anyPass} Is `true` when at least one predicate is `true`.
 * @see {@link nonePass} Is `true` when no predicate is `true`.
 * @see {@link exactlyOne} Checks a list of booleans instead of predicates.
 */
export function exactlyOnePass<Value>(
    predicates: readonly PredicateType<Value>[],
): PredicateType<Value> {
    return (value) => {
        let matchCount = 0;
        for (const predicate of predicates) {
            if (predicate(value)) {
                matchCount += 1;
                if (matchCount > 1) return false;
            }
        }

        return matchCount === 1;
    };
}
