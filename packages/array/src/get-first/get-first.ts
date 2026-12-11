import type { GetFirstArgumentsType } from "./get-first.type.js";
import { readItem } from "../utils/array.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Returns the first item of an array.
 *
 * A bare array and `{ array, defaultValue }` are both accepted. The array
 * is not mutated. An empty array returns `defaultValue` when that property
 * is present, including `0` and `false`. When the property is absent, an
 * empty array returns `undefined`. A hole in the first position is
 * `undefined` and does not fall through to `defaultValue`. A non-array
 * returns `undefined`.
 */
export function getFirst<Item>(array: readonly Item[]): Item | undefined;
/**
 * @returns The first item, or `defaultValue` when `array` is empty.
 */
export function getFirst<Item, DefaultValue>(
    getFirstArguments: GetFirstArgumentsType<Item, DefaultValue> & {
        defaultValue: DefaultValue;
    },
): Item | DefaultValue;
/**
 * @returns The first item, or `undefined` when `array` is empty.
 */
export function getFirst<Item>(
    getFirstArguments: GetFirstArgumentsType<Item>,
): Item | undefined;
export function getFirst(
    input: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function getFirst(input: object): unknown;
export function getFirst(input: unknown): unknown {
    const getFirstArguments =
        readArrayArguments<GetFirstArgumentsType<unknown>>(input);
    if (getFirstArguments === undefined) return undefined;

    const array = readArray(getFirstArguments.array);
    if (array === undefined) return undefined;
    if (array.length === 0) {
        if ("defaultValue" in getFirstArguments)
            return getFirstArguments.defaultValue;

        return undefined;
    }

    return readItem({ array, index: 0 });
}
