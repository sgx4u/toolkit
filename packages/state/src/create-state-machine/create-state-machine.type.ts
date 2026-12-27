import type {
    MachineEventType,
    MachineSnapshotType,
    StateMachineDefinitionType,
} from "../types/state-machine.type.js";

/** The definition of a machine and where its errors go. */
export type CreateStateMachineArgumentsType<
    State extends string,
    Context,
    Event extends MachineEventType,
> = StateMachineDefinitionType<State, Context, Event> & {
    /**
     * Gets what a listener throws or rejects with. Without it, a thrown error
     * is thrown again by `send`, after every listener ran, and a rejected
     * promise stays unhandled.
     */
    onError?: (error: unknown) => void;
};

/** A running state machine. */
export type StateMachineType<
    State extends string,
    Context,
    Event extends MachineEventType,
> = {
    /** Takes the transition for the event, or does nothing. */
    send: (event: Event) => void;
    /** Returns the name of the current state. */
    getState: () => State;
    /** Returns the current data: the same object until a change. */
    getContext: () => Context;
    /** Reports whether `send` of this event would take a transition. */
    can: (event: Event) => boolean;
    /** Reports whether the current state is one of `states`. */
    matches: (...states: State[]) => boolean;
    /**
     * Calls `listener` after the state or the context changed, and returns a
     * function that stops it.
     */
    subscribe: (
        listener: (
            snapshot: MachineSnapshotType<State, Context>,
            previousSnapshot: MachineSnapshotType<State, Context>,
        ) => unknown,
    ) => () => void;
    /**
     * Resolves with the first snapshot that passes `predicate`, which may be
     * the current one. It rejects with the reason of `signal` when that aborts.
     */
    waitFor: (
        predicate: (snapshot: MachineSnapshotType<State, Context>) => boolean,
        signal?: AbortSignal,
    ) => Promise<MachineSnapshotType<State, Context>>;
};
