import type { PredicateType } from "../types/predicate.type.js";
import type {
    AnyGuardType,
    TypeGuardListType,
} from "../types/type-guard.type.js";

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
 * When the list is written in the call and holds only type guards of the same
 * parameter type, the result is a type guard that proves one of their types. One
 * plain predicate, or one generic guard that proves no known type on its own,
 * such as `(value: T | null): value is T`, makes the result a plain predicate:
 * a guard that is `false` for a reason its type does not name would tell
 * TypeScript a wrong type. Write each guard itself, not a choice between two
 * such as `flag ? isText : isNumber`, which TypeScript reads as one guard for
 * both types.
 *
 * @example
 * const isOutOfRange = anyPass([
 *     (value: number) => value < 0,
 *     (value: number) => value > 10,
 * ]);
 * isOutOfRange(20) // true
 * isOutOfRange(5) // false
 * anyPass([])("anything") // false
 * const isText = (value: unknown): value is string => typeof value === "string";
 * const isNumber = (value: unknown): value is number => typeof value === "number";
 * [1, "a", null].filter(anyPass([isNumber, isText])) // typed (number | string)[]
 * @see {@link allPass} Is `true` when every predicate is `true`.
 * @see {@link nonePass} Is `true` when every predicate is `false`.
 * @see {@link exactlyOnePass} Is `true` when exactly one predicate is `true`.
 */
export function anyPass<Value, Proved extends readonly [Value, ...Value[]]>(
    predicates: TypeGuardListType<Value, Proved> &
        readonly PredicateType<Value>[],
): AnyGuardType<Value, Proved>;
export function anyPass<Value>(
    predicates: readonly PredicateType<Value>[],
): PredicateType<Value>;
export function anyPass<Value>(
    predicates: readonly PredicateType<Value>[],
): PredicateType<Value> {
    return (value) => predicates.some((predicate) => predicate(value));
}
