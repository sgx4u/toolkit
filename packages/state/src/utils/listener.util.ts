/** One listener call, with the places its error can go. */
type CallListenerArgumentsType = {
    call: () => unknown;
    onError: ((error: unknown) => void) | undefined;
    errors: unknown[];
};

/**
 * Calls one listener so that its failure does not stop the next one. An error
 * or a rejection goes to `onError`. Without `onError` a thrown error is added
 * to `errors`, and a rejected promise is left unhandled.
 */
export function callListener({
    call,
    onError,
    errors,
}: CallListenerArgumentsType): void {
    try {
        const result = call();
        if (onError !== undefined && isThenable(result)) {
            result.then(undefined, onError);
        }
    } catch (error) {
        reportError({ error, onError, errors });
    }
}

/** Gives an error to `onError`, or keeps it in `errors` to be thrown later. */
export function reportError({
    error,
    onError,
    errors,
}: {
    error: unknown;
    onError: ((error: unknown) => void) | undefined;
    errors: unknown[];
}): void {
    if (onError === undefined) {
        errors.push(error);
        return;
    }

    try {
        onError(error);
    } catch (handlerError) {
        errors.push(handlerError);
    }
}

/** Throws the collected errors: one as it is, several as an `AggregateError`. */
export function throwCollected(errors: unknown[]): void {
    if (errors.length === 0) return;
    if (errors.length === 1) throw errors[0];

    throw new AggregateError(errors, `${errors.length} errors were thrown`);
}

/**
 * Reports whether `value` can be waited for.
 *
 * @example
 * isThenable(Promise.resolve()) // true
 */
export function isThenable(value: unknown): value is PromiseLike<unknown> {
    return (
        typeof (value as PromiseLike<unknown> | undefined)?.then === "function"
    );
}
