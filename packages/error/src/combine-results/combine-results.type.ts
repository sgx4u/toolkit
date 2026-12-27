import type {
    FailureType,
    ResultType,
    SuccessType,
} from "../types/result.type.js";

/** The values of a list of results, in the same places. */
export type ResultValuesType<
    Results extends readonly ResultType<unknown, unknown>[],
> = {
    -readonly [Index in keyof Results]: Extract<
        Results[Index],
        SuccessType<unknown>
    >["value"];
};

/** The errors a list of results can hold: `never` when none can fail. */
export type ResultErrorType<
    Results extends readonly ResultType<unknown, unknown>[],
> = Extract<Results[number], FailureType<unknown>>["error"];

/** The arguments of `combineResults`, when it is not given a bare list. */
export type CombineResultsArgumentsType<
    Results extends readonly ResultType<unknown, unknown>[],
> = {
    /** The results to combine. */
    results: Results;
    /**
     * Whether a failure holds the list of all errors instead of the first one.
     *
     * @defaultValue `false`
     */
    isCollectingErrors?: boolean;
};
