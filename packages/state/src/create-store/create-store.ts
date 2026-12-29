import { isPlainObject } from "@sgx4u/object";
import { createComputedValue } from "../create-computed-value/create-computed-value.js";
import { createCell } from "../utils/cell.util.js";
import { registerSource } from "../utils/channel.util.js";
import type {
    CreateStoreArgumentsType,
    StoreType,
} from "./create-store.type.js";

/**
 * Creates a small store for state that several parts of an app share.
 *
 * `setState` never changes the old state: it makes a new object, so change
 * the state only through it. When every given field already holds its value
 * (`Object.is`), the state object stays and nobody is told. `getState` and
 * `subscribe` need no `this` and fit React's `useSyncExternalStore` as they
 * are. Listeners get the new state and the one before, run in the order they
 * subscribed, and a listener that throws does not stop the others. A listener
 * that an earlier one removes in the same round is still called for that
 * change. A change made inside a listener reaches the listeners after the
 * current round.
 *
 * @throws What a listener threw, from the call that made the change, when
 * there is no `onError`; several errors come as one `AggregateError`.
 * @throws An `Error` when listeners change the state 10,000 times in a row.
 * @example
 * const cart = createStore({ initialState: { items: 0, coupon: "" } });
 * cart.setState(({ items }) => ({ items: items + 1 }));
 * cart.getState(); // { items: 1, coupon: "" }
 * const items = cart.select((state) => state.items);
 * items.get(); // 1
 * cart.reset();
 * items.get(); // 0
 * @see {@link createObservableValue} One value instead of a state object.
 * @see {@link createSelector} Derived data that is computed only when needed.
 * @see {@link persistStore} Saves the state and loads it again.
 * @see {@link batchUpdates} Several changes, one notification.
 */
export function createStore<State extends object>({
    initialState,
    onError,
}: CreateStoreArgumentsType<State>): StoreType<State> {
    const cell = createCell({ initialValue: initialState, onError });
    const store: StoreType<State> = {
        getState: cell.get,
        setState: (update) => {
            const state = cell.get();
            const partial =
                typeof update === "function" ? update(state) : update;
            cell.write(mergeState(state, partial));
        },
        subscribe: cell.subscribe,
        select: (selector, isEqual) =>
            createComputedValue({
                sources: [store],
                compute: selector,
                ...(isEqual && { isEqual }),
                ...(onError && { onError }),
            }),
        reset: () => cell.write(initialState),
        waitFor: cell.waitFor,
    };
    registerSource(store, cell.channel);

    return store;
}

/** Returns the state with the fields of `partial`, or `state` if none differ. */
function mergeState<State extends object>(
    state: State,
    partial: Partial<State>,
): State {
    if (!isPlainObject(state) || !isPlainObject(partial)) {
        return partial as State;
    }

    const isChanged = Reflect.ownKeys(partial).some(
        (key) =>
            !Object.hasOwn(state, key) ||
            !Object.is(state[key as keyof State], partial[key as keyof State]),
    );

    return isChanged ? { ...state, ...partial } : state;
}
