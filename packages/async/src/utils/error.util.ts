/** The error a platform throws when work takes too long. */
export function timeoutError(message: string): DOMException {
    return new DOMException(message, "TimeoutError");
}

/** The error a platform throws when work is called off. */
export function abortError(message: string): DOMException {
    return new DOMException(message, "AbortError");
}

/** Whether `error` is an object whose `name` is `name`, from any realm. */
export function hasErrorName(error: unknown, name: string): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "name" in error &&
        error.name === name
    );
}
