import type { KeyedCopyType } from "../types/keyed-copy.type.js";
import type { MapValuesArgumentsType } from "./map-values.type.js";

/**
 * Copies an object with each value replaced by what the mapper returns.
 *
 * The keys and their order stay the same, and an optional key stays optional in the result type.
 *
 * @example
 * mapValues({ object: { a: 1, b: 2 }, mapper: (value) => value * 10 });
 * // { a: 10, b: 20 }
 *
 * @see {@link mapKeys}
 * @see {@link mapEntries}
 * @see {@link mapValuesDeep}
 */
export function mapValues<Source extends object, Result>({
    object,
    mapper,
}: MapValuesArgumentsType<Source, Result>): KeyedCopyType<
    Source,
    { -readonly [Key in keyof Source as Key]: Result },
    Result
> {
    return Object.fromEntries(
        Object.entries(object).map(([key, value]) => [key, mapper(value, key)]),
    ) as KeyedCopyType<
        Source,
        { -readonly [Key in keyof Source as Key]: Result },
        Result
    >;
}
