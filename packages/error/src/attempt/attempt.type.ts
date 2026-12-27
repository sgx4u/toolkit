import type { ErrorConstructorType } from "../types/error-class.type.js";

/** The arguments of `attempt`, when only some errors are caught. */
export type AttemptArgumentsType<
    Value,
    ErrorClass extends ErrorConstructorType = ErrorConstructorType,
> = {
    /** The function to run. It is called once, with nothing. */
    run: () => Value;
    /**
     * The errors to catch, matched with `instanceof`. Anything else is thrown
     * on. An empty list catches nothing.
     */
    errorClasses: readonly ErrorClass[];
};
