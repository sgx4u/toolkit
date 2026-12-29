import { readProperty, setProperty } from "../utils/value.util.js";

/** The deepest cause that is rebuilt, so that no data overflows the stack. */
const maxDepth = 500;

/** The most errors one call rebuilds, so that no data can stall it. */
const maxErrors = 10_000;

/** Keys set on their own, and keys that would change how the error behaves. */
const skippedKeys = /* @__PURE__ */ new Set([
    "name",
    "message",
    "stack",
    "__proto__",
    "constructor",
    "toString",
    "valueOf",
]);

/** The built-in classes a name is turned back into. */
const builtInClasses = [
    EvalError,
    RangeError,
    ReferenceError,
    SyntaxError,
    TypeError,
    URIError,
];

/**
 * Rebuilds an `Error` from the data `serializeError` writes, such as after
 * `JSON.parse`.
 *
 * Data without a text `name` and `message` gives `undefined`. Data with a list
 * of `errors` gives an `AggregateError`, whatever its name. Otherwise a
 * built-in name such as `TypeError` gives that class, and any other name an
 * `Error`. The name is always the one in the data. Causes, aggregated errors and
 * the `error` and `suppressed` of a `SuppressedError` are rebuilt too, up to
 * 500 levels and 10,000 errors, and what is beyond that or part of a cycle
 * stays as the data it is. Other properties are copied, except `__proto__`,
 * `constructor`, `toString` and `valueOf`. A class of your own is not restored,
 * although the `is` guard of `createErrorClass` still knows its errors. Without
 * a `stack` in the data the stack is only the name and the message.
 *
 * @example
 * const error = deserializeError({ name: "TypeError", message: "Bad id" });
 * error instanceof TypeError // true
 *
 * @example
 * deserializeError({ message: "not one" }) // undefined
 *
 * @see {@link serializeError}
 */
export function deserializeError(data: unknown): Error | undefined {
    return rebuildError(data, { open: new Set(), remaining: maxErrors });
}

/** What one call keeps track of. */
type RebuildStateType = {
    /** The data of the errors above the one being rebuilt. */
    open: Set<unknown>;
    /** How many more errors may be rebuilt. */
    remaining: number;
};

/** One error from its data, or `undefined` when the data is not an error. */
function rebuildError(
    data: unknown,
    state: RebuildStateType,
): Error | undefined {
    const name = readProperty(data, "name");
    const message = readProperty(data, "message");
    if (typeof name !== "string" || typeof message !== "string") {
        return undefined;
    }

    state.remaining -= 1;
    state.open.add(data);
    const errors = readProperty(data, "errors");
    const error = createError(name, message, errors, state);
    const stack = readProperty(data, "stack");
    setProperty(
        error,
        "stack",
        typeof stack === "string" ? stack : `${name}: ${message}`,
        false,
    );
    for (const key of Object.keys(data as object)) {
        if (skippedKeys.has(key)) continue;
        // A list of errors is already rebuilt. Other `errors` are data.
        if (key === "errors" && Array.isArray(errors)) continue;
        const value = readProperty(data, key);
        const isInnerError =
            key === "cause" ||
            (name === "SuppressedError" &&
                (key === "error" || key === "suppressed"));
        if (isInnerError) {
            setProperty(error, key, rebuildValue(value, state), false);
        } else {
            setProperty(error, key, value, true);
        }
    }

    state.open.delete(data);

    return error;
}

/** The empty error of the right class, with its name and message. */
function createError(
    name: string,
    message: string,
    errors: unknown,
    state: RebuildStateType,
): Error {
    const BuiltIn = builtInClasses.find((candidate) => candidate.name === name);
    const error = Array.isArray(errors)
        ? new AggregateError(
              errors.map((item) => rebuildValue(item, state)),
              message,
          )
        : new (BuiltIn ?? Error)(message);
    setProperty(error, "name", name, false);

    return error;
}

/** A nested error rebuilt, or the value as it is when it is no error. */
function rebuildValue(value: unknown, state: RebuildStateType): unknown {
    const isBeyond =
        state.open.size > maxDepth ||
        state.remaining <= 0 ||
        state.open.has(value);

    return isBeyond ? value : (rebuildError(value, state) ?? value);
}
