import type { AnyFunctionType } from "../types/any-function.type.js";

export type MemoizeArgumentsType<Run extends AnyFunctionType, Key> = {
    /** The function whose results are kept. It gets every argument. */
    run: Run;
    /**
     * Gives the key of a call, from all its arguments. Calls with the same key
     * share one result. Keys are compared as the keys of a `Map`, so two
     * objects with the same contents are two keys.
     */
    getKey: (
        this: ThisParameterType<Run>,
        ...arguments_: Parameters<Run>
    ) => Key;
};

/**
 * `never` when a function with these parameters can take more than one argument,
 * which `memoize` without `getKey` refuses.
 */
export type SingleArgumentType<Arguments> = Arguments extends [] | [unknown?]
    ? Arguments
    : // The constraint itself, which a generic `run` is first checked against.
      never[] extends Arguments
      ? Arguments extends never[]
          ? Arguments
          : never
      : never;

/** The function itself, typed as given, with the results it keeps. */
export type MemoizedType<Run extends AnyFunctionType, Key> = Run & {
    /** The kept results by key. Read it, or delete one to have it run again. */
    readonly cache: Map<Key, ReturnType<Run>>;
    /** Forgets every result. */
    clear: () => void;
};
