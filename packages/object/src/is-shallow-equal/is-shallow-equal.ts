import type { IsEqualArgumentsType } from "../is-equal/is-equal.type.js";
import { isPlainObject } from "../is-plain-object/is-plain-object.js";

/**
 * Says whether two values are the same one level deep.
 *
 * Two arrays or two plain objects are equal when they hold the same items or keys and each value is
 * the same by `Object.is`. Arrays must also have the same length. Everything else is compared by
 * `Object.is`. Symbol keys are ignored.
 *
 * @example
 * isShallowEqual({ first: { a: 1 }, second: { a: 1 } });
 * // true
 *
 * @example
 * isShallowEqual({ first: { a: {} }, second: { a: {} } });
 * // false
 *
 * @see {@link isEqual}
 */
export function isShallowEqual({
    first,
    second,
}: IsEqualArgumentsType): boolean {
    if (Object.is(first, second)) return true;

    const areLists = Array.isArray(first) && Array.isArray(second);
    if (!areLists && !(isPlainObject(first) && isPlainObject(second))) {
        return false;
    }

    // Empty slots are not keys, so the lengths are compared too.
    if (areLists && first.length !== second.length) return false;

    const left = first as Record<string, unknown>;
    const right = second as Record<string, unknown>;
    const keys = Object.keys(left);

    return (
        keys.length === Object.keys(right).length &&
        keys.every(
            (key) =>
                Object.hasOwn(right, key) && Object.is(left[key], right[key]),
        )
    );
}
