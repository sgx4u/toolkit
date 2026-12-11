import { typeError } from "./errors.util.js";

/**
 * Throws when `item` is not ordered against itself under `<=`.
 *
 * `NaN`, an invalid `Date`, `undefined` (and so a hole) and any object whose
 * primitive value is `NaN` compare `false` against every value, so a minimum
 * or maximum taken with `<` or `>` would depend on where they sit. A value
 * that is ordered against itself passes; comparing two different kinds,
 * such as a string and a number, is left to `<`.
 *
 * @throws {@link TypeError} When `item <= item` is `false`.
 */
export function assertOrderedItem({
    functionName,
    item,
}: {
    functionName: string;
    item: unknown;
}): void {
    if (!((item as number) <= (item as number))) {
        throw typeError({
            functionName,
            name: "items",
            requirement:
                "values ordered by < when `by` is omitted, not NaN, an invalid Date, or undefined",
            received: item,
        });
    }
}
