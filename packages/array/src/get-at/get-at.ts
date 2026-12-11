import type { GetAtArgumentsType } from "./get-at.type.js";
import { readItem, resolveIndex } from "../utils/array.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the item at `index`.
 *
 * A negative index counts from the end. A non-integer index, or an index
 * outside the array, returns `undefined` and does not throw. The result is
 * the item itself, not a copy of the array. A hole is `undefined`. The
 * array is not mutated. A non-array `array`, or a non-object argument,
 * returns `undefined`.
 *
 * @returns The item at `index`, or `undefined` when the index cannot be read.
 * @example
 * getAt({ array: [1, 2, 3], index: -1 });
 */
export function getAt<Item>(
    getAtArguments: GetAtArgumentsType<Item>,
): Item | undefined;
export function getAt(
    getAtArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function getAt(getAtArguments: object): unknown;
export function getAt(getAtArguments: unknown): unknown {
    const parsed =
        readArgumentRecord<GetAtArgumentsType<unknown>>(getAtArguments);
    if (parsed === undefined) return undefined;

    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const index = resolveIndex({ index: parsed.index, length: array.length });
    if (index === undefined) return undefined;

    return readItem({ array, index });
}
