import type { EventEmitterType } from "../create-event-emitter/create-event-emitter.type.js";

/** How the events wait until they are read. */
export type IterateEventsOptionsType = {
    /** Ends the loop. Events that were not read yet are dropped. */
    signal?: AbortSignal;
    /**
     * The most events that wait to be read: a positive integer or `Infinity`.
     *
     * @defaultValue `1000`
     */
    maximumBuffered?: number;
    /**
     * Which event is lost when one arrives and the buffer is full: the oldest
     * one waiting, or the newest, the one that arrived.
     *
     * @defaultValue `"oldest"`
     */
    drop?: "oldest" | "newest";
};

/** The events of an `EventTarget` to read. */
export type IterateTargetEventsArgumentsType = IterateEventsOptionsType & {
    /** What sends the events. */
    source: EventTarget;
    /** The type of the events. */
    name: string;
};

/** The events of an emitter to read. */
export type IterateEmitterEventsArgumentsType<
    Events extends object,
    Name extends keyof Events & string,
> = IterateEventsOptionsType & {
    /** An emitter of `createEventEmitter`. */
    source: EventEmitterType<Events>;
    /** The name of the events. */
    name: Name;
};
