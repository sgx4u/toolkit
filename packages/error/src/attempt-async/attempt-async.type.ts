import type { ErrorConstructorType } from "../types/error-class.type.js";

/** The arguments of `attemptAsync`, when only some errors are caught. */
export type AttemptAsyncArgumentsType<
    Value,
    ErrorClass extends ErrorConstructorType = ErrorConstructorType,
> = {
    /** A promise, or a function that returns one. A function is called once. */
    run: PromiseLike<Value> | (() => Value | PromiseLike<Value>);
    /**
     * The errors to catch, matched with `instanceof`. Anything else rejects the
     * returned promise. An empty list catches nothing.
     */
    errorClasses: readonly ErrorClass[];
};
