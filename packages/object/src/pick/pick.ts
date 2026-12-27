import type { KeyedCopyType } from "../types/keyed-copy.type.js";
import type { PickArgumentsType } from "./pick.type.js";

/**
 * Copies the listed keys of an object into another object.
 *
 * A key the object does not have itself is left out. The values are not copied. An array gives a
 * plain object keyed by index.
 *
 * @example
 * pick({ object: { id: 1, name: "Ann", password: "x" }, keys: ["id", "name"] });
 * // { id: 1, name: "Ann" }
 *
 * @see {@link omit}
 * @see {@link pickBy}
 */
export function pick<Source extends object, Key extends keyof Source>({
    object,
    keys,
}: PickArgumentsType<Source, Key>): KeyedCopyType<Source, Pick<Source, Key>> {
    return Object.fromEntries(
        keys
            .filter((key) => Object.hasOwn(object, key))
            .map((key) => [key, object[key]]),
    ) as KeyedCopyType<Source, Pick<Source, Key>>;
}
