import type { ResultType } from "../types/result.type.js";
import type {
    CombineResultsArgumentsType,
    ResultErrorType,
    ResultValuesType,
} from "./combine-results.type.js";

/**
 * Turns many results into one: all the values, or the errors of what failed.
 *
 * The values keep the order and the types of the results. For results that are
 * awaited inside the call, only the `results` field keeps the type of each
 * place: `combineResults({ results: await Promise.all([…]) })`. A failure holds
 * the error of the first failed result, or with `isCollectingErrors` the list
 * of every error. When the flag is only known at run time, the type of the
 * error is one error or a list. An empty list is a success with no values.
 *
 * @example
 * combineResults([{ ok: true, value: 1 }, { ok: true, value: "a" }])
 * // { ok: true, value: [1, "a"] }
 *
 * @example
 * combineResults({
 *     results: [
 *         { ok: false, error: "no name" },
 *         { ok: true, value: 1 },
 *         { ok: false, error: "no age" },
 *     ],
 *     isCollectingErrors: true,
 * });
 * // { ok: false, error: ["no name", "no age"] }
 *
 * @see {@link attempt}
 * @see {@link unwrap}
 */
export function combineResults<
    const Results extends readonly ResultType<unknown, unknown>[],
>(
    results: Results,
): ResultType<ResultValuesType<Results>, ResultErrorType<Results>>;
export function combineResults<
    const Results extends readonly ResultType<unknown, unknown>[],
>(
    input: CombineResultsArgumentsType<Results> & { isCollectingErrors: true },
): ResultType<ResultValuesType<Results>, ResultErrorType<Results>[]>;
export function combineResults<
    const Results extends readonly ResultType<unknown, unknown>[],
>(
    input: CombineResultsArgumentsType<Results> & {
        isCollectingErrors?: false;
    },
): ResultType<ResultValuesType<Results>, ResultErrorType<Results>>;
export function combineResults<
    const Results extends readonly ResultType<unknown, unknown>[],
>(
    input: CombineResultsArgumentsType<Results>,
): ResultType<
    ResultValuesType<Results>,
    ResultErrorType<Results> | ResultErrorType<Results>[]
>;
export function combineResults(
    input:
        | readonly ResultType<unknown, unknown>[]
        | CombineResultsArgumentsType<readonly ResultType<unknown, unknown>[]>,
): ResultType<unknown[], unknown> {
    const { results, isCollectingErrors = false } =
        "results" in input ? input : { results: input };
    const values: unknown[] = [];
    const errors: unknown[] = [];
    for (const result of results) {
        if (result.ok) values.push(result.value);
        else if (isCollectingErrors) errors.push(result.error);
        else return { ok: false, error: result.error };
    }

    return errors.length > 0
        ? { ok: false, error: errors }
        : { ok: true, value: values };
}
