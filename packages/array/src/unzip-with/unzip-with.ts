import type { UnzipWithArgumentsType } from "./unzip-with.type.js";
import { rowsToColumns } from "../utils/columns.util.js";
import { assertFunction } from "../utils/iteratee.util.js";
import {
    readArray,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Turns rows into columns and combines each column.
 *
 * Shorter rows contribute `undefined` for missing cells. A slot that is
 * not an array counts as an empty row. `combine` is checked before the
 * source array is read. The input is not mutated.
 *
 * @throws {@link TypeError} When `combine` is not a function.
 */
export function unzipWith<Result>(
    unzipWithArguments: UnzipWithArgumentsType<Result>,
): Result[] | undefined;
export function unzipWith(
    unzipWithArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function unzipWith(unzipWithArguments: object): unknown[] | undefined;
export function unzipWith(unzipWithArguments: unknown): unknown[] | undefined {
    const resolved =
        readArgumentRecord<UnzipWithArgumentsType<unknown>>(unzipWithArguments);
    if (resolved === undefined) return undefined;

    const combine = readCombine(resolved.combine);
    const array = readArray(resolved.array);
    if (array === undefined) return undefined;

    return rowsToColumns(array).map((column) => combine(...column));
}

/**
 * @throws {@link TypeError} When `combine` is not a function.
 */
function readCombine(combine: unknown): (...items: unknown[]) => unknown {
    assertFunction({
        functionName: "unzipWith",
        name: "combine",
        value: combine,
    });
    return combine as (...items: unknown[]) => unknown;
}
