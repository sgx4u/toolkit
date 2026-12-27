import type {
    ReadableValueType,
    ValueListenerType,
} from "../types/observable.type.js";

/** The first state of a store. */
export type CreateStoreArgumentsType<State extends object> = {
    /** The state `getState` returns at first, and after `reset`. */
    initialState: State;
    /**
     * Gets what a listener throws or rejects with. Without it, a thrown error
     * is thrown again by the call that made the change, after every listener
     * ran, and a rejected promise stays unhandled.
     */
    onError?: (error: unknown) => void;
};

/** Shared state, its changes and its listeners. */
export type StoreType<State extends object> = {
    /** Returns the state: the same object until a change. */
    getState: () => State;
    /**
     * Merges the given fields into the state, one level deep. A function gets
     * the current state and returns the fields. A state or an update that is
     * not a plain object replaces the state.
     */
    setState: (
        update: Partial<State> | ((state: State) => Partial<State>),
    ) => void;
    /** Calls `listener` after each change, and returns a function that stops it. */
    subscribe: (listener: ValueListenerType<State>) => () => void;
    /**
     * Returns one part of the state as a value of its own. Its listeners hear
     * only of changes of that part, as `isEqual` sees it (`Object.is` when left
     * out).
     */
    select: <Selected>(
        selector: (state: State) => Selected,
        isEqual?: (value: Selected, nextValue: Selected) => boolean,
    ) => ReadableValueType<Selected>;
    /** Goes back to the initial state. */
    reset: () => void;
    /**
     * Resolves with the first state that passes `predicate`, which may be the
     * current one. It rejects with the reason of `signal` when that aborts.
     */
    waitFor: (
        predicate: (state: State) => boolean,
        signal?: AbortSignal,
    ) => Promise<State>;
};
