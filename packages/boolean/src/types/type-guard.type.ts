import type { PredicateType } from "./predicate.type.js";

/**
 * A list of type guards that all take a `Value`, one for each type of
 * `Proved`. It is what `allPass` and `anyPass` read the proved types from.
 */
export type TypeGuardListType<
    Value,
    Proved extends readonly [Value, ...Value[]],
> = {
    readonly [Index in keyof Proved]: (value: Value) => value is Proved[Index];
};

/** A type guard that proves every type of a list. */
export type AllGuardsType<
    Value,
    Proved extends readonly unknown[],
> = GuardOrPredicateType<Value, Proved, IntersectionOfType<Proved>>;

/** A type guard that proves one type of a list. */
export type AnyGuardType<
    Value,
    Proved extends readonly unknown[],
> = GuardOrPredicateType<Value, Proved, Proved[number]>;

/**
 * A type guard for `Narrowed`, or a plain predicate when `false` could then
 * mean something the type does not say: a list with a spread can hold guards
 * its type does not tell of, and a generic guard proves only `unknown` or
 * `never` while it still refuses, or passes, some values.
 */
type GuardOrPredicateType<
    Value,
    Proved extends readonly unknown[],
    Narrowed,
> = number extends Proved["length"]
    ? PredicateType<Value>
    : true extends {
            [Index in keyof Proved]: unknown extends Proved[Index]
                ? true
                : [Proved[Index]] extends [never]
                  ? true
                  : false;
        }[number]
      ? PredicateType<Value>
      : (value: Value) => value is Extract<Narrowed, Value>;

/** The intersection of the types of a list. */
type IntersectionOfType<Types extends readonly unknown[]> =
    Types extends readonly [infer First, ...infer Rest]
        ? First & IntersectionOfType<Rest>
        : unknown;
