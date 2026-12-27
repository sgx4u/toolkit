import type { PredicateType } from "../types/predicate.type.js";
import type {
    AllGuardsType,
    TypeGuardListType,
} from "../types/type-guard.type.js";

/**
 * Combines predicates into one that is `true` when every predicate is `true`.
 *
 * The predicates run in list order, and the run stops at the first one that
 * returns `false`, so later predicates are not called. With an empty list the
 * returned predicate is always `true`. The list is read each time the returned
 * predicate is called, and it is not changed. An error thrown by a predicate
 * reaches the caller of the returned predicate.
 *
 * When the list is written in the call and holds only type guards of the same
 * parameter type, the result is a type guard that proves all their types. One
 * plain predicate, or one generic guard that proves no known type on its own,
 * such as `(value: T | null): value is T`, makes the result a plain predicate:
 * a guard that is `false` for a reason its type does not name would tell
 * TypeScript a wrong type. Write each guard itself, not a choice between two
 * such as `flag ? isText : isNumber`, which TypeScript reads as one guard for
 * both types.
 *
 * @example
 * const isSmallPositive = allPass([
 *     (value: number) => value > 0,
 *     (value: number) => value < 10,
 * ]);
 * isSmallPositive(5) // true
 * isSmallPositive(20) // false
 * allPass([])("anything") // true
 * const isText = (value: unknown): value is string => typeof value === "string";
 * const isEmpty = (value: unknown): value is "" => value === "";
 * ["a", 1, ""].filter(allPass([isText, isEmpty])) // [""], typed ""[]
 * @see {@link anyPass} Is `true` when at least one predicate is `true`.
 * @see {@link nonePass} Is `true` when every predicate is `false`.
 * @see {@link exactlyOnePass} Is `true` when exactly one predicate is `true`.
 */
export function allPass<Value, Proved extends readonly [Value, ...Value[]]>(
    predicates: TypeGuardListType<Value, Proved> &
        readonly PredicateType<Value>[],
): AllGuardsType<Value, Proved>;
export function allPass<Value>(
    predicates: readonly PredicateType<Value>[],
): PredicateType<Value>;
export function allPass<Value>(
    predicates: readonly PredicateType<Value>[],
): PredicateType<Value> {
    return (value) => predicates.every((predicate) => predicate(value));
}
