import { createCell } from "../utils/cell.util.js";
import { registerSource } from "../utils/channel.util.js";
import type {
    CreateObservableValueArgumentsType,
    ObservableValueType,
} from "./create-observable-value.type.js";

/**
 * Creates a value that tells its listeners when it changes.
 *
 * `get` returns a new value as soon as `set` is called. Listeners run in the
 * order they subscribed, with the new value and the one each heard of before,
 * or had when it subscribed. A listener that an earlier one removes in the
 * same round is still called for that change. A change made inside a listener
 * reaches the listeners after the current round, so each of them sees values in
 * order, though some may be skipped. A listener that throws does not stop the
 * others. No method needs a `this`.
 *
 * @throws What a listener threw, from the call that made the change, when
 * there is no `onError`; several errors come as one `AggregateError`.
 * @throws An `Error` when listeners change the value 10,000 times in a row.
 * @example
 * const count = createObservableValue({ initialValue: 1 });
 * const stop = count.subscribe((value, previousValue) => {
 *     console.log(previousValue, value); // logs 1 2
 * });
 * count.set(2);
 * stop();
 * @see {@link createComputedValue} A value worked out from others.
 * @see {@link createStore} State with several fields.
 * @see {@link createHistory} A value with undo and redo.
 */
export function createObservableValue<Value>({
    initialValue,
    isEqual,
    onError,
}: CreateObservableValueArgumentsType<Value>): ObservableValueType<Value> {
    const { get, subscribe, waitFor, write, channel } = createCell({
        initialValue,
        isEqual,
        onError,
    });
    const observable: ObservableValueType<Value> = {
        get,
        subscribe,
        waitFor,
        set: write,
        update: (getNext) => write(getNext(get())),
    };
    registerSource(observable, channel);

    return observable;
}
