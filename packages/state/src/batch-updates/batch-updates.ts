import { runBatch } from "../utils/channel.util.js";

/**
 * Runs several changes and tells each listener once, after the last one.
 *
 * `get` and `getState` see every change at once; only the listeners wait. A
 * listener is not told when the value ends equal (`Object.is`, or its
 * `isEqual`) to the one it last heard of, or had when it subscribed. A store
 * compares its state object and a state machine its context object, not their
 * fields, so one that is changed and changed back as a new object is reported.
 * A value that is changed again in the same call is not seen by a `waitFor`.
 * It covers observable values, computed values, stores, histories and state
 * machines, and nested calls wait for the outer one. The changes are kept when
 * `run` throws. An async `run` is only covered up to its first `await`.
 *
 * @returns What `run` returns.
 * @throws What `run` or a listener without `onError` threw; several errors
 * come as one `AggregateError`.
 * @throws An `Error` when listeners change a value 10,000 times in a row.
 * @example
 * const form = createStore({ initialState: { name: "", email: "" } });
 * form.subscribe((state) => console.log(state.name)); // logs "Ada" once
 * batchUpdates(() => {
 *     form.setState({ name: "Ada" });
 *     form.setState({ email: "ada@example.com" });
 * });
 * @see {@link createStore} State with several fields.
 * @see {@link createObservableValue} One watched value.
 */
export function batchUpdates<Result>(run: () => Result): Result {
    return runBatch(run);
}
