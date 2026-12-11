import type { EqualsType } from "../types/equals.type.js";
import type { ReplaceItemArgumentsType } from "./replace-item.type.js";
import { copyArray } from "../utils/array.util.js";
import { resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";
import { typeError } from "../utils/errors.util.js";

/**
 * Replaces the first match, or every match, and returns a new array.
 *
 * Comparison is SameValueZero unless `equals` is set. `NaN` matches `NaN`
 * by default. No match returns a shallow copy. A present `equals` that is
 * not a function throws before the source array is read. The input is not
 * mutated.
 *
 * @returns The new array, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `equals` is present and is not a function, or `all` is present and is not a boolean.
 */
export function replaceItem<Item>(
    replaceItemArguments: ReplaceItemArgumentsType<Item>,
): Item[] | undefined {
    const resolved =
        readArgumentRecord<ReplaceItemArgumentsType<Item>>(
            replaceItemArguments,
        );
    if (resolved === undefined) return undefined;
    if (resolved.equals !== undefined) {
        resolveEquals(resolved.equals, "replaceItem");
    }
    if (resolved.all !== undefined && typeof resolved.all !== "boolean") {
        throw typeError({
            functionName: "replaceItem",
            name: "all",
            requirement: "a boolean",
            received: resolved.all,
        });
    }

    const array = readArray<Item>(resolved.array);
    if (array === undefined) return undefined;

    return replaceMatches({
        array,
        item: resolved.item,
        replacement: resolved.replacement,
        equals: resolveEquals(resolved.equals, "replaceItem"),
        all: resolved.all === true,
    });
}

/**
 * Copies `array`, replacing the first match or every match.
 *
 * @returns The new array. A miss is a shallow copy.
 */
function replaceMatches<Item>({
    array,
    item,
    replacement,
    equals,
    all,
}: {
    array: readonly Item[];
    item: Item;
    replacement: Item;
    equals: EqualsType<Item>;
    all: boolean;
}): Item[] {
    const copy = copyArray(array);
    for (let index = 0; index < copy.length; index += 1) {
        if (!equals({ left: copy[index] as Item, right: item })) {
            continue;
        }
        copy[index] = replacement;
        if (!all) {
            break;
        }
    }

    return copy;
}
