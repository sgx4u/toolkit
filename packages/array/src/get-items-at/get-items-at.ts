import type { GetItemsAtArgumentsType } from "./get-items-at.type.js";
import { readItem, resolveIndex } from "../utils/array.util.js";
import { typeError } from "../utils/errors.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Returns the items at `indexes`, skipping indexes that cannot be read.
 *
 * A negative index counts from the end. An out-of-range index and a
 * non-integer are skipped rather than throwing. Duplicates are preserved,
 * in the order of `indexes`. A hole is returned as `undefined` and is not
 * skipped. The result is a new array. The input array and `indexes` are
 * not mutated. When the argument is an arguments object, `indexes` is checked
 * before `array`. A non-object argument returns `undefined`. A non-array
 * `array` returns `undefined`.
 *
 * @throws {@link TypeError} When `indexes` is not an array.
 */
export function getItemsAt<Item>(
    getItemsAtArguments: GetItemsAtArgumentsType<Item>,
): Item[] | undefined;
export function getItemsAt(
    getItemsAtArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function getItemsAt(getItemsAtArguments: object): unknown[] | undefined;
export function getItemsAt(
    getItemsAtArguments: unknown,
): unknown[] | undefined {
    const parsed =
        readArgumentRecord<GetItemsAtArgumentsType<unknown>>(
            getItemsAtArguments,
        );
    if (parsed === undefined) return undefined;
    if (!Array.isArray(parsed.indexes)) {
        throw typeError({
            functionName: "getItemsAt",
            name: "indexes",
            requirement: "an array",
            received: parsed.indexes,
        });
    }

    const array = readArray(parsed.array);
    if (array === undefined) return undefined;

    const result: unknown[] = [];
    for (let position = 0; position < parsed.indexes.length; position += 1) {
        const index = readItem({ array: parsed.indexes, index: position });
        if (typeof index !== "number") {
            continue;
        }

        const resolvedIndex = resolveIndex({ index, length: array.length });
        if (resolvedIndex === undefined) {
            continue;
        }

        result.push(readItem({ array, index: resolvedIndex }));
    }

    return result;
}
