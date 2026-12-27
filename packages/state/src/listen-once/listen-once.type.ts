/** Which event to wait for. */
export type ListenOnceArgumentsType<EventType extends Event = Event> = {
    /** What sends the event, such as an element or a `WebSocket`. */
    target: EventTarget;
    /** The type of the event, such as `"open"` or `"load"`. */
    name: string;
    /**
     * Decides which event of `name` ends the wait: the first it returns `true`
     * for. It is not asked about `rejectNames`. What it throws rejects the
     * promise.
     *
     * @defaultValue every event of `name` passes
     */
    filter?: (event: EventType) => boolean;
    /**
     * Event types that mean the wait failed, such as `"error"` or `"close"`:
     * the first of them rejects the promise. It rejects with the `error` of
     * that event when that is an `Error`, else with a new `Error` whose `cause`
     * is the event. A type equal to `name` is ignored here.
     *
     * @defaultValue `[]`
     */
    rejectNames?: readonly string[];
    /** Ends the wait: the promise rejects with its reason. */
    signal?: AbortSignal;
};
