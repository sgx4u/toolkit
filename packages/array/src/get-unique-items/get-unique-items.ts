import type { EqualsType } from "../types/equals.type.js";
import type {
    GetUniqueItemsArgumentsType,
    UniqueKeepType,
} from "./get-unique-items.type.js";
import { assertChoice } from "../utils/errors.util.js";
import { resolveEquals, uniqueInOrder } from "../utils/equality.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

const keepNames = ["first", "last"] as const;

/**
 * Drops duplicate items, keeping the first or last occurrence.
 *
 * Pass a bare array, or `{ array, equals, keep }`. Order is the order of
 * the kept occurrences. `keep` defaults to `"first"`. `"last"` keeps the
 * later item and still walks left to right, so `[1, 2, 1]` becomes
 * `[2, 1]`. The default equality is SameValueZero.
 *
 * @returns The kept items. A bare array always returns an array. An arguments object returns `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 * @throws {@link RangeError} When `keep` is not `"first"` or `"last"`.
 */
export function getUniqueItems<Item>(array: readonly Item[]): Item[];
export function getUniqueItems<Item>(
    getUniqueItemsArguments: GetUniqueItemsArgumentsType<Item>,
): Item[] | undefined;
export function getUniqueItems(input: unknown): unknown[] | undefined;
export function getUniqueItems(input: unknown): unknown[] | undefined {
    const resolved =
        readArrayArguments<GetUniqueItemsArgumentsType<unknown>>(input);
    if (resolved === undefined) return undefined;

    assertChoice({
        functionName: "getUniqueItems",
        name: "keep",
        value: resolved.keep,
        choices: keepNames,
    });
    const equals = resolveEquals(
        resolved.equals as EqualsType<unknown> | undefined,
        "getUniqueItems",
    );
    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    const keep: UniqueKeepType = resolved.keep ?? "first";
    return uniqueInOrder({ array, equals, keep });
}
