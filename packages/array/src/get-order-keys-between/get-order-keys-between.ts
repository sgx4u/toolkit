import type { GetOrderKeysBetweenArgumentsType } from "./get-order-keys-between.type.js";
import { assertNonNegativeInteger } from "../utils/number.util.js";
import {
    assertOrderKeyBounds,
    createOrderKey,
} from "../utils/order-key.util.js";
import type { OrderKeyBoundsType } from "../utils/order-key.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Returns `count` keys in ascending order that all sort between two keys.
 *
 * Use it to give a list its first keys, to insert several items at one place,
 * or to replace keys that have grown long. Between two neighbouring keys,
 * such as `"a0"` and `"a1"`, they are spread evenly over the gap, so they stay
 * shorter than keys made one after another. They follow the rules of
 * `getOrderKeyBetween` and mix with its keys. A `count` of 0 gives `[]`.
 *
 * @throws {@link RangeError} When `count` is not a whole number of at least 0 or is above 1,000,000, when `before` or `after` is not an order key, or when `before` is greater than or equal to `after`.
 * @example
 * getOrderKeysBetween({ count: 3 }) // ["a0", "a1", "a2"]
 * getOrderKeysBetween({ before: "a0", after: "a1", count: 3 }) // ["a0G", "a0V", "a0l"]
 * @see {@link getOrderKeyBetween} Returns one key, and says how to compare keys.
 */
export function getOrderKeysBetween({
    count,
    before,
    after,
}: GetOrderKeysBetweenArgumentsType): string[] {
    const functionName = "getOrderKeysBetween";
    assertNonNegativeInteger({ functionName, name: "count", value: count });
    assertResultCount({ functionName, count });
    assertOrderKeyBounds({ functionName, before, after });

    if (after === undefined) return appendKeys({ before, count });
    if (before === undefined) return prependKeys({ after, count });

    return spreadKeys({ before, after, count });
}

/** Creates each key after the last one, which keeps the keys short. */
function appendKeys({
    before,
    count,
}: {
    before: string | undefined;
    count: number;
}): string[] {
    const keys: string[] = [];
    let previous = before;
    while (keys.length < count) {
        previous = createOrderKey({ before: previous, after: undefined });
        keys.push(previous);
    }

    return keys;
}

/** Creates each key before the last one, and returns them in ascending order. */
function prependKeys({
    after,
    count,
}: {
    after: string;
    count: number;
}): string[] {
    const keys: string[] = [];
    let next = after;
    while (keys.length < count) {
        next = createOrderKey({ before: undefined, after: next });
        keys.push(next);
    }

    return keys.reverse();
}

/** Creates the middle key first, then fills each side of it the same way. */
function spreadKeys({
    before,
    after,
    count,
}: OrderKeyBoundsType & { count: number }): string[] {
    if (count === 0) return [];

    const middle = createOrderKey({ before, after });
    const leftCount = Math.floor((count - 1) / 2);

    return [
        ...spreadKeys({ before, after: middle, count: leftCount }),
        middle,
        ...spreadKeys({ before: middle, after, count: count - 1 - leftCount }),
    ];
}
