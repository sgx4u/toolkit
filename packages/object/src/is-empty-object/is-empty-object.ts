import { isPlainObject } from "../is-plain-object/is-plain-object.js";

/**
 * Says whether a value is a plain object without any keys.
 *
 * Symbol keys are not counted. Anything that is not a plain object, such as `[]`, gives `false`.
 *
 * @example
 * isEmptyObject({});
 * // true
 *
 * @see {@link isPlainObject}
 */
export function isEmptyObject(value: unknown): boolean {
    return isPlainObject(value) && Object.keys(value).length === 0;
}
