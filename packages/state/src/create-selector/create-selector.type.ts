/** A function that picks one part of the state. */
export type SelectorType<State> = (state: State) => unknown;

/** The inputs of a selector and what to make of them. */
export type CreateSelectorArgumentsType<
    State,
    Selectors extends readonly SelectorType<State>[],
    Result,
> = {
    /** Cheap functions that pick the parts of the state the result needs. */
    selectors: Selectors & readonly SelectorType<State>[];
    /** Makes the result from the picked parts, in the order of `selectors`. */
    combine: (
        ...inputs: {
            [Index in keyof Selectors]: Selectors[Index] extends (
                state: never,
            ) => infer Input
                ? Input
                : never;
        }
    ) => Result;
};
