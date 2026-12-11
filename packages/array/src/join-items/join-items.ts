import type { JoinItemsArgumentsType } from "./join-items.type.js";
import { readItem } from "../utils/array.util.js";
import { typeError } from "../utils/errors.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Joins formatted items into one string.
 *
 * `separator` defaults to `", "`. `format` defaults to `String`. One item
 * is just the formatted item. Zero items is `""`. Two items use
 * `lastSeparator` when it is set, otherwise `separator`. Three or more
 * items use `separator` between every pair except the last, then
 * `lastSeparator` or `separator` before the last. A present `format` that
 * is not a function, or a present `separator` or `lastSeparator` that is
 * not a string, throws before the source array is read.
 *
 * A bare array is the same as `{ array }`.
 *
 * @returns The joined text, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `format` is present and is not a function, or when `separator` or `lastSeparator` is present and is not a string.
 * @example
 * joinItems({ array: ["A", "B", "C"], lastSeparator: ", and " });
 */
export function joinItems<Item>(array: readonly Item[]): string | undefined;
export function joinItems<Item>(
    joinItemsArguments: JoinItemsArgumentsType<Item>,
): string | undefined;
export function joinItems(
    joinItemsArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function joinItems(joinItemsArguments: object): string | undefined;
export function joinItems(joinItemsArguments: unknown): string | undefined {
    const resolved =
        readArrayArguments<JoinItemsArgumentsType<unknown>>(joinItemsArguments);
    if (resolved === undefined) return undefined;
    if (
        resolved.format !== undefined &&
        typeof resolved.format !== "function"
    ) {
        throw typeError({
            functionName: "joinItems",
            name: "format",
            requirement: "a function",
            received: resolved.format,
        });
    }

    assertOptionalString({ name: "separator", value: resolved.separator });
    assertOptionalString({
        name: "lastSeparator",
        value: resolved.lastSeparator,
    });
    const array = readArray(resolved.array);
    if (array === undefined) return undefined;

    const format =
        resolved.format === undefined
            ? (item: unknown) => String(item)
            : (resolved.format as (item: unknown, index: number) => string);
    const separator =
        resolved.separator === undefined ? ", " : resolved.separator;
    const lastSeparator =
        resolved.lastSeparator === undefined
            ? separator
            : resolved.lastSeparator;
    return joinFormatted({ array, format, separator, lastSeparator });
}

/**
 * @throws {@link TypeError} When `value` is present and is not a string.
 */
function assertOptionalString({
    name,
    value,
}: {
    name: string;
    value: unknown;
}): void {
    if (value === undefined || typeof value === "string") return;

    throw typeError({
        functionName: "joinItems",
        name,
        requirement: "a string",
        received: value,
    });
}

/** Formats every item, then joins them. */
function joinFormatted({
    array,
    format,
    separator,
    lastSeparator,
}: {
    array: readonly unknown[];
    format: (item: unknown, index: number) => string;
    separator: string;
    lastSeparator: string;
}): string {
    if (array.length === 0) return "";

    const parts: string[] = [];
    for (let index = 0; index < array.length; index += 1) {
        if (index > 0) {
            parts.push(index === array.length - 1 ? lastSeparator : separator);
        }

        parts.push(textFrom(format(readItem({ array, index }), index)));
    }

    return parts.join("");
}

function textFrom(formatted: unknown): string {
    return typeof formatted === "string" ? formatted : String(formatted);
}
