/**
 * A value another can be computed from: an observable value, a store or a
 * state machine.
 */
export type ComputedSourceType =
    { get: () => unknown } | { getState: () => unknown };

/** The value that a source holds. */
export type SourceValueType<Source> = Source extends {
    getState: () => infer Value;
}
    ? Value
    : Source extends { get: () => infer Value }
      ? Value
      : never;

/** The sources of a computed value and how to work it out. */
export type CreateComputedValueArgumentsType<
    Sources extends readonly ComputedSourceType[],
    Value,
> = {
    /**
     * Observable values, computed values, histories, stores and state machines
     * made by this package. A state machine gives its state name.
     */
    sources: readonly [...Sources];
    /** Works out the value from the values of the sources, in their order. */
    compute: (
        ...values: {
            [Index in keyof Sources]: SourceValueType<Sources[Index]>;
        }
    ) => Value;
    /**
     * Reports whether two results are the same. An equal result keeps the
     * earlier one and no change is reported.
     *
     * @defaultValue `Object.is`
     */
    isEqual?: (value: Value, nextValue: Value) => boolean;
    /**
     * Gets what a listener throws or rejects with, and what `compute` throws
     * after a change. Without it, a thrown error is thrown again by the call
     * that made the change, and a rejected promise stays unhandled.
     */
    onError?: (error: unknown) => void;
};
