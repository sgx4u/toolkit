/**
 * Gives a result that calls `forget` when it is a promise that rejects.
 *
 * A promise comes back as a second promise with the same outcome, so a
 * rejection that nobody handles is still reported. Any other value comes back
 * as it is.
 *
 * @example
 * forgetOnReject(1, () => {}) // 1
 */
export function forgetOnReject<Result>(
    result: Result,
    forget: () => void,
): Result {
    // Not every thenable: a `then` of a query builder starts its query. Not
    // `instanceof`: a promise of another realm, as of a `vm` context, fails it.
    if (Object.prototype.toString.call(result) !== "[object Promise]") {
        return result;
    }

    return (result as Promise<unknown>).then(undefined, (error: unknown) => {
        forget();
        throw error;
    }) as Result;
}
