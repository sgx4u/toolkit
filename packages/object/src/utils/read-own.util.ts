import { isContainer } from "./is-container.util.js";

/**
 * Returns an array or plain object as it is, and the own properties of any other object, so that a
 * class instance given whole is read like a plain object.
 *
 * @example
 * readOwn(new URLSearchParams());
 * // {}
 */
export function readOwn<Value extends object>(object: Value): Value {
    return isContainer(object) ? object : { ...object };
}
