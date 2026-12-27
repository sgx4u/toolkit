import type { ServerSentEventInputType } from "../types/server-sent-event.type.js";

/** Arguments for {@link createServerSentEventChannel}. */
export type CreateServerSentEventChannelArgumentsType = {
    /**
     * How many of the last events are kept for a client that comes back, a
     * whole number of 0 or more, or `Infinity`.
     *
     * @defaultValue 1000
     */
    historySize?: number;
    /**
     * How many published events may wait for one subscriber before it is
     * dropped, a whole number of 1 or more, or `Infinity`. The events replayed
     * to it from the history do not count.
     *
     * @defaultValue 1000
     */
    maximumQueueSize?: number;
};

/** An event of a channel, which always has an id. */
export type ServerSentChannelEventType = ServerSentEventInputType & {
    /** The id it was published with, or the one the channel gave it. */
    id: string;
};

/** Arguments for `subscribe` of a channel. */
export type ServerSentChannelSubscribeArgumentsType = {
    /**
     * The `Last-Event-ID` of a client that comes back: it first gets the kept
     * events after that one. An id the channel does not keep, and `""`, give
     * every kept event. Without it only events published from now on come.
     */
    lastEventId?: string | undefined;
    /** Ends the subscription. */
    signal?: AbortSignal;
};

/** The events of one subscriber, read with `for await`. */
export type ServerSentChannelSubscriptionType =
    AsyncIterableIterator<ServerSentChannelEventType> & {
        /**
         * True when events after `lastEventId` may be gone: the id is not
         * kept, or `""` was given and the history has dropped events. The
         * client may then need to load its state again.
         */
        readonly hasMissedEvents: boolean;
    };

/** Sends each published event to every subscriber. */
export type ServerSentEventChannelType = {
    /**
     * Sends an event to every subscriber, keeps it in the history, and returns
     * its id.
     */
    publish(event: ServerSentEventInputType): string;
    /** Starts reading the events. */
    subscribe(
        subscribeArguments?: ServerSentChannelSubscribeArgumentsType,
    ): ServerSentChannelSubscriptionType;
    /** Ends every subscription after the events that are still waiting. */
    close(): void;
};
