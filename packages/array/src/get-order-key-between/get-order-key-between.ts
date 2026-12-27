import type { GetOrderKeyBetweenArgumentsType } from "./get-order-key-between.type.js";
import {
    assertOrderKeyBounds,
    createOrderKey,
} from "../utils/order-key.util.js";

/**
 * Returns a key that sorts strictly between two keys by plain code-unit order.
 *
 * Compare keys with `<`, not with a language collation: a database column that
 * stores them needs a binary (`"C"`) collation. Two people who insert at the
 * same place at once get the same key. A missing `before` means the start of
 * the list, a missing `after` the end, and neither gives a first key. Keys use
 * `0-9A-Za-z` only. Repeated appending or prepending grows the key slowly,
 * because the integer part changes length instead of adding a digit on every
 * step. A key can always be inserted between any two results.
 *
 * @throws {@link RangeError} When `before` or `after` is not a key this function made, or when `before` is greater than or equal to `after`.
 * @example
 * getOrderKeyBetween({}) // "a0"
 * getOrderKeyBetween({ before: "a0" }) // "a1"
 * getOrderKeyBetween({ after: "a0" }) // "Zz"
 * getOrderKeyBetween({ before: "a0", after: "a1" }) // "a0V"
 * @see {@link getOrderKeysBetween} Returns several keys at once, spread evenly.
 * @see {@link sortBy} Sorts items; order keys compare as plain strings.
 */
export function getOrderKeyBetween({
    before,
    after,
}: GetOrderKeyBetweenArgumentsType = {}): string {
    assertOrderKeyBounds({
        functionName: "getOrderKeyBetween",
        before,
        after,
    });

    return createOrderKey({ before, after });
}
