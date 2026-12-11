import type { EqualsType } from "../types/equals.type.js";
import type { WithoutValuesArgumentsType } from "./without-values.type.js";
import { membershipFrom, resolveEquals } from "../utils/equality.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Copies `array` without the items that appear in `values`.
 *
 * This is a difference against one list. Duplicates that are not excluded
 * stay, in the original order. The result is always a new array. `NaN`
 * matches `NaN`, and `-0` matches `0`, unless `equals` says otherwise.
 *
 * @returns The remaining items, or `undefined` when `array` or `values` is not an array.
 * @throws {@link TypeError} When `equals` is present and is not a function.
 */
export function withoutValues<Item>(
    withoutValuesArguments: WithoutValuesArgumentsType<Item>,
): Item[] | undefined;
export function withoutValues(
    withoutValuesArguments: unknown,
): unknown[] | undefined;
export function withoutValues(
    withoutValuesArguments: unknown,
): unknown[] | undefined {
    const resolved = readArgumentRecord<WithoutValuesArgumentsType<unknown>>(
        withoutValuesArguments,
    );
    if (resolved === undefined) return undefined;

    const equals = resolveEquals(
        resolved.equals as EqualsType<unknown> | undefined,
        "withoutValues",
    );
    const array = readArray<unknown>(resolved.array);
    const values = readArray<unknown>(resolved.values);
    if (array === undefined || values === undefined) return undefined;

    const excluded = membershipFrom({
        array: values,
        equals,
        membersAreLater: true,
    });
    const result: unknown[] = [];
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as unknown;
        if (excluded.has(item)) {
            continue;
        }

        result.push(item);
    }

    return result;
}
