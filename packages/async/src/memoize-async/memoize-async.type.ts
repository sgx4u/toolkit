import type { CreateCacheArgumentsType } from "../create-cache/create-cache.type.js";

export type MemoizeAsyncArgumentsType<Input, Result> = Omit<
    CreateCacheArgumentsType<unknown, Result>,
    "timeToLive"
> & {
    /** The function to cache. It gets the input of the call that starts it. */
    run: (input: Input) => Result | PromiseLike<Result>;
    /**
     * The key of an input. Calls with the same key share one result, so it must
     * hold everything the result depends on. Without it the input is the key, so
     * two objects with equal fields are two keys.
     *
     * @defaultValue The input.
     */
    getKey?: (input: Input) => unknown;
    /**
     * Milliseconds a result lasts after it arrives, above 0, or a function that
     * works it out from the result, such as from the `expiresIn` of a token.
     * The function is asked once for each load. With 0 or less from it, the
     * callers get the result and it is not cached.
     *
     * @defaultValue Infinity
     */
    timeToLive?: number | ((loaded: { input: Input; value: Result }) => number);
};
