import type { KeyedCopyType } from "../types/keyed-copy.type.js";
import type { PickByArgumentsType } from "./pick-by.type.js";

/**
 * Copies the entries of an object that the predicate accepts.
 *
 * The predicate is called once for each own string key, in key order. The values are not copied.
 * An array gives a plain object keyed by index.
 *
 * @example
 * pickBy({ object: { a: 1, b: 2 }, predicate: (value) => value > 1 });
 * // { b: 2 }
 *
 * @see {@link omitBy}
 * @see {@link pick}
 */
export function pickBy<Source extends object>({
    object,
    predicate,
}: PickByArgumentsType<Source>): KeyedCopyType<Source, Partial<Source>> {
    return Object.fromEntries(
        Object.entries(object).filter(([key, value]) => predicate(value, key)),
    ) as KeyedCopyType<Source, Partial<Source>>;
}
