import type {
    CreateSelectorArgumentsType,
    SelectorType,
} from "./create-selector.type.js";

/**
 * Returns a memoized function from state to derived data.
 *
 * `combine` runs only when one of the picked parts differs (`Object.is`) from
 * the call before; otherwise the earlier result, the same object, comes back.
 * One result is remembered, so a selector shared by callers with different
 * states computes on every switch. A state object that was passed last time is
 * not read again, so treat state as unchangeable.
 *
 * @throws From the returned function, what a selector or `combine` throws.
 * @example
 * const selectOpen = createSelector({
 *     selectors: [
 *         (state: { todos: string[]; done: string[] }) => state.todos,
 *         (state) => state.done,
 *     ],
 *     combine: (todos, done) => todos.filter((todo) => !done.includes(todo)),
 * });
 * const state = { todos: ["a", "b"], done: ["a"] };
 * selectOpen(state); // ["b"]
 * selectOpen(state) === selectOpen({ ...state }); // true
 * @see {@link createStore} The state a selector reads.
 * @see {@link createComputedValue} A derived value that can be watched.
 */
export function createSelector<
    State,
    const Selectors extends readonly SelectorType<State>[],
    Result,
>({
    selectors,
    combine,
}: CreateSelectorArgumentsType<State, Selectors, Result>): (
    state: State,
) => Result {
    const pickers: readonly SelectorType<State>[] = selectors;
    let last: { state: State; inputs: unknown[]; result: Result } | undefined;

    return (state) => {
        if (last !== undefined && Object.is(last.state, state)) {
            return last.result;
        }

        const inputs = pickers.map((picker) => picker(state));
        const isUnchanged = last?.inputs.every((input, index) =>
            Object.is(input, inputs[index]),
        );
        const result =
            last !== undefined && isUnchanged
                ? last.result
                : (combine as unknown as (...values: unknown[]) => Result)(
                      ...inputs,
                  );
        last = { state, inputs, result };

        return result;
    };
}
