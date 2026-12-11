import type { CreateWindowsArgumentsType } from "./create-windows.type.js";
import { typeError } from "../utils/errors.util.js";
import { assertPositiveInteger } from "../utils/number.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { assertItemCount } from "../utils/result-limit.util.js";
import { countWindowItems } from "../utils/window.util.js";

/**
 * Copies fixed windows starting at `0`, `step`, `2 * step`, and so on.
 *
 * `step` defaults to `1` when omitted (an explicit `null` throws) and
 * `partial` defaults to `true`. A partial window is shorter than `size`
 * because it reaches the end of the array. Set `partial` to `false` to drop
 * it. The input is not mutated.
 *
 * @returns The windows, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `size` or `step` is not a number, or when `partial` is present and is not a boolean.
 * @throws {@link RangeError} When `size` or `step` is not a positive finite integer, or when the windows would hold more than 10,000,000 items in all.
 */
export function createWindows<Item>(
    createWindowsArguments: CreateWindowsArgumentsType<Item>,
): Item[][] | undefined;
export function createWindows(
    createWindowsArguments: unknown,
): unknown[][] | undefined;
export function createWindows(
    createWindowsArguments: unknown,
): unknown[][] | undefined {
    const resolved = readArgumentRecord<CreateWindowsArgumentsType<unknown>>(
        createWindowsArguments,
    );
    if (resolved === undefined) return undefined;

    const size = assertPositiveInteger({
        functionName: "createWindows",
        name: "size",
        value: resolved.size,
    });
    const step = assertPositiveInteger({
        functionName: "createWindows",
        name: "step",
        value: resolved.step === undefined ? 1 : resolved.step,
    });
    if (
        resolved.partial !== undefined &&
        typeof resolved.partial !== "boolean"
    ) {
        throw typeError({
            functionName: "createWindows",
            name: "partial",
            requirement: "a boolean",
            received: resolved.partial,
        });
    }

    const array = readArray<unknown>(resolved.array);
    if (array === undefined) return undefined;

    const partial = resolved.partial ?? true;
    assertItemCount({
        functionName: "createWindows",
        // The windows hold at most length * length items, so the array's
        // length always drives the count.
        name: "array",
        received: array,
        itemCount: countWindowItems({
            length: array.length,
            size,
            step,
            partial,
        }),
        results: "windows",
    });
    return collectWindows({ array, size, step, partial });
}

/** Copies each window that starts on a step boundary. */
function collectWindows<Item>({
    array,
    size,
    step,
    partial,
}: {
    array: readonly Item[];
    size: number;
    step: number;
    partial: boolean;
}): Item[][] {
    const windows: Item[][] = [];
    for (let start = 0; start < array.length; start += step) {
        const end = Math.min(start + size, array.length);
        if (!partial && end - start < size) {
            break;
        }

        const window: Item[] = [];
        for (let index = start; index < end; index += 1) {
            window.push(array[index] as Item);
        }

        windows.push(window);
    }

    return windows;
}
