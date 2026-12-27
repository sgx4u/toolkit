export type ShareInFlightArgumentsType<Input, Result> = {
    /** The function to share. It gets the input of the call that starts it. */
    run: (input: Input) => Result | PromiseLike<Result>;
    /**
     * The key of an input. Calls with the same key share one result. Without it
     * the input is the key, so two objects with equal fields are two keys.
     *
     * @defaultValue The input.
     */
    getKey?: (input: Input) => unknown;
};
