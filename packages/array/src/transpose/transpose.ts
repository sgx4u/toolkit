import { rowsToColumns } from "../utils/columns.util.js";

/**
 * Turns rows into columns.
 *
 * The result width is the longest row. A shorter row is padded with
 * `undefined`. A slot that is not an array counts as an empty row. An
 * empty matrix returns `[]`. The input is not mutated. A non-array
 * returns `undefined`.
 *
 * @param matrix - Rows to transpose. Pass the matrix itself, not an arguments object.
 */
export function transpose(matrix: readonly unknown[]): unknown[][];
export function transpose(
    matrix: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function transpose(matrix: object): unknown[][] | undefined;
export function transpose(matrix: unknown): unknown[][] | undefined {
    if (!Array.isArray(matrix)) return undefined;

    return rowsToColumns(matrix);
}
