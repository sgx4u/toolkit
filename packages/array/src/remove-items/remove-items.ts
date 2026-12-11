import type { EqualsType } from "../types/equals.type.js";
import type { PredicateType } from "../types/iteratee.type.js";
import type { RemoveItemsArgumentsType } from "./remove-items.type.js";
import { typeError } from "../utils/errors.util.js";
import { resolveEquals, sameValueZero } from "../utils/equality.util.js";
import { assertPredicate } from "../utils/iteratee.util.js";
import {
    assertNotBareArray,
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Removes items that match a predicate or equal one of a list of values.
 *
 * At least one of `predicate` and `values` is required, even when `array`
 * is not an array. When both are set, an item is removed when either matches. A
 * present predicate that is not a function, a present `values` that is not
 * an array, and a present `equals` that is not a function throw before the
 * source array is read. `NaN` matches `NaN` under the default comparison.
 * A bare array throws, because `predicate` or `values` is always needed.
 *
 * @returns The kept items, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When the argument is a bare array, when neither `predicate` nor `values` is given, even when `array` is not an array, when a present matcher has the wrong type, or when `equals` is present and is not a function.
 */
export function removeItems<Item>(
    removeItemsArguments: RemoveItemsArgumentsType<Item>,
): Item[] | undefined {
    assertNotBareArray({
        functionName: "removeItems",
        input: removeItemsArguments,
        fieldName: "values",
    });
    const resolved =
        readArgumentRecord<RemoveItemsArgumentsType<Item>>(
            removeItemsArguments,
        );
    if (resolved === undefined) return undefined;
    if (resolved.predicate === undefined && resolved.values === undefined) {
        throw new TypeError(
            'removeItems: expected "predicate" or "values" to be provided, but received neither.',
        );
    }

    if (
        resolved.predicate !== undefined &&
        typeof resolved.predicate !== "function"
    ) {
        throw typeError({
            functionName: "removeItems",
            name: "predicate",
            requirement: "a function",
            received: resolved.predicate,
        });
    }

    if (resolved.values !== undefined && !Array.isArray(resolved.values)) {
        throw typeError({
            functionName: "removeItems",
            name: "values",
            requirement: "an array",
            received: resolved.values,
        });
    }

    const equals = resolveEquals(resolved.equals, "removeItems");
    const array = readArray<Item>(resolved.array);
    if (array === undefined) return undefined;

    const predicate =
        resolved.predicate === undefined
            ? undefined
            : assertPredicate<Item>({
                  functionName: "removeItems",
                  name: "predicate",
                  predicate: resolved.predicate,
              });
    const values = Array.isArray(resolved.values) ? resolved.values : undefined;
    return rejectMatches({ array, predicate, values, equals });
}

/**
 * Copies items that match neither the predicate nor `values`.
 *
 * @param predicate - Optional predicate. Absent when the caller passed only values.
 * @param values - Optional values. Absent when the caller passed only a predicate.
 */
function rejectMatches<Item>({
    array,
    predicate,
    values,
    equals,
}: {
    array: readonly Item[];
    predicate: PredicateType<Item> | undefined;
    values: readonly Item[] | undefined;
    equals: EqualsType<Item>;
}): Item[] {
    const isListed = listedValueTest({ values, equals });
    const result: Item[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const matchesPredicate =
            predicate !== undefined && predicate(item, index, array);
        const matchesValue = isListed !== undefined && isListed(item);
        if (matchesPredicate || matchesValue) {
            continue;
        }

        result.push(item);
    }

    return result;
}

/**
 * Builds the test for "`item` equals one of `values`".
 *
 * SameValueZero is what a native `Set` uses, so the default looks each item
 * up in one `Set` instead of scanning `values` per item. A custom `equals`
 * is called as `{ left: item, right: value }`: `array` is the earlier input.
 *
 * @returns The test, or `undefined` when no `values` were passed.
 */
function listedValueTest<Item>({
    values,
    equals,
}: {
    values: readonly Item[] | undefined;
    equals: EqualsType<Item>;
}): ((item: Item) => boolean) | undefined {
    if (values === undefined) return undefined;
    if (equals === sameValueZero) {
        const listed = new Set(values);
        return (item) => listed.has(item);
    }

    // Array.from reads a hole as undefined, as the Set above does.
    const listed = Array.from(values);
    return (item) =>
        listed.some((value) => equals({ left: item, right: value }));
}
