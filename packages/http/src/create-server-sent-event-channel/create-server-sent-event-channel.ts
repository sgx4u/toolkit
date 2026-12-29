import { onAbort } from "@sgx4u/async";
import { formatServerSentEvent } from "../format-server-sent-event/format-server-sent-event.js";
import type { ServerSentEventInputType } from "../types/server-sent-event.type.js";
import { assertCount } from "../utils/assert-number.util.js";
import { toHeaderValue } from "../utils/header-value.util.js";
import type {
    CreateServerSentEventChannelArgumentsType,
    ServerSentChannelEventType,
    ServerSentChannelSubscribeArgumentsType,
    ServerSentChannelSubscriptionType,
    ServerSentEventChannelType,
} from "./create-server-sent-event-channel.type.js";

const functionName = "createServerSentEventChannel";

/** What the channel calls on each subscriber. */
type SubscriberType = {
    deliver(event: ServerSentChannelEventType): void;
    finish(): void;
};

/** A first in, first out list that does not move its items on each read. */
type QueueType<Item> = {
    push(item: Item): void;
    shift(): Item | undefined;
    clear(): void;
    toArray(): Item[];
    readonly size: number;
};

/**
 * Makes a channel that sends each published event to every subscriber, and
 * gives a client that comes back what it missed.
 *
 * A subscription goes straight into {@link createServerSentEventResponse}. An
 * event published without an `id` gets one that is made of a random part of
 * the channel and a count, so an id from before a server restart is not taken
 * for a new one. A subscriber that falls more than `maximumQueueSize` events
 * behind gets the ones that are waiting and then an error, which breaks its
 * response, so its client connects again and reads what the history still
 * holds. Events that are no longer kept are lost to it, and `hasMissedEvents`
 * says so. `lastEventId` may be the header as your server reads it, also for
 * an id with letters outside ASCII. After `close`, a new subscriber still gets
 * the kept events it asks for.
 *
 * Give each event its own id, with no space or tab at either end, which a
 * header drops. With a repeated id, replay starts after the oldest kept one, so
 * a client may get an event twice but none that is kept is left out.
 *
 * The history and the subscribers live in the memory of one process. With
 * several servers, a client has to come back to the same one.
 *
 * @throws {RangeError} When `historySize` or `maximumQueueSize` is out of range, and from `publish` for an event that {@link formatServerSentEvent} refuses.
 * @throws {Error} From `publish` after `close`.
 * @example
 * const channel = createServerSentEventChannel();
 * channel.publish({ data: "one", id: "1" });
 * channel.publish({ data: "two", id: "2" });
 * const subscription = channel.subscribe({ lastEventId: "1" });
 * channel.close();
 * for await (const event of subscription) {
 *     event.data // "two"
 * }
 * @see {@link connectServerSentEvents} Sends `Last-Event-ID` when it reconnects.
 */
export function createServerSentEventChannel({
    historySize = 1000,
    maximumQueueSize = 1000,
}: CreateServerSentEventChannelArgumentsType = {}): ServerSentEventChannelType {
    assertCount({
        functionName,
        name: "historySize",
        value: historySize,
        minimum: 0,
    });
    assertCount({
        functionName,
        name: "maximumQueueSize",
        value: maximumQueueSize,
        minimum: 1,
    });

    const prefix = Math.random().toString(36).slice(2, 8);
    const history = createQueue<ServerSentChannelEventType>();
    const subscribers = new Set<SubscriberType>();
    let count = 0;
    let droppedId: string | undefined;
    let isClosed = false;

    /** Finds the kept events a subscriber has not seen. */
    function replay(lastEventId: string | undefined): {
        events: ServerSentChannelEventType[];
        hasMissedEvents: boolean;
    } {
        if (lastEventId === undefined) {
            return { events: [], hasMissedEvents: false };
        }

        const kept = history.toArray();
        if (lastEventId === "") {
            return { events: kept, hasMissedEvents: droppedId !== undefined };
        }
        // The client has the newest event that was dropped: all that is kept
        // came after it.
        if (droppedId !== undefined && isSameId(droppedId, lastEventId)) {
            return { events: kept, hasMissedEvents: false };
        }

        const index = kept.findIndex(({ id }) => isSameId(id, lastEventId));
        if (index === -1) return { events: kept, hasMissedEvents: true };

        return { events: kept.slice(index + 1), hasMissedEvents: false };
    }

    return {
        publish(event: ServerSentEventInputType) {
            if (isClosed) {
                throw new Error(`${functionName}: the channel is closed`);
            }

            const id = event.id ?? `${prefix}-${count + 1}`;
            const stored = { ...event, id };
            // An event that cannot be written must fail here, not in each response.
            formatServerSentEvent(stored);
            count += 1;

            history.push(stored);
            if (history.size > historySize) droppedId = history.shift()!.id;
            for (const subscriber of subscribers) subscriber.deliver(stored);

            return id;
        },
        subscribe({
            lastEventId,
            signal,
        }: ServerSentChannelSubscribeArgumentsType = {}) {
            const { events, hasMissedEvents } = replay(lastEventId);

            return createSubscription({
                events,
                hasMissedEvents,
                maximumQueueSize,
                subscribers,
                isClosed,
                signal,
            });
        },
        close() {
            isClosed = true;
            for (const subscriber of subscribers) subscriber.finish();
        },
    };
}

/** Makes an empty queue. */
function createQueue<Item>(): QueueType<Item> {
    let items: Item[] = [];
    let head = 0;

    return {
        push(item) {
            items.push(item);
        },
        shift() {
            if (head === items.length) return undefined;
            const item = items[head];
            head += 1;
            // Read items are cut off once they are half of the list.
            if (head * 2 >= items.length) {
                items = items.slice(head);
                head = 0;
            }

            return item;
        },
        clear() {
            items = [];
            head = 0;
        },
        toArray: () => items.slice(head),
        get size() {
            return items.length - head;
        },
    };
}

/**
 * Reports whether a `Last-Event-ID` means this id, given as it is or as a
 * server reads it from the header.
 */
function isSameId(id: string, lastEventId: string): boolean {
    return id === lastEventId || toHeaderValue(id) === lastEventId;
}

/** Makes the iterator of one subscriber and adds it to the channel. */
function createSubscription({
    events,
    hasMissedEvents,
    maximumQueueSize,
    subscribers,
    isClosed,
    signal,
}: {
    events: ServerSentChannelEventType[];
    hasMissedEvents: boolean;
    maximumQueueSize: number;
    subscribers: Set<SubscriberType>;
    isClosed: boolean;
    signal: AbortSignal | undefined;
}): ServerSentChannelSubscriptionType {
    const queue = createQueue<ServerSentChannelEventType>();
    for (const event of events) queue.push(event);
    const waiting = createQueue<{
        resolve: (
            result: IteratorResult<ServerSentChannelEventType, undefined>,
        ) => void;
        reject: (error: Error) => void;
    }>();
    let replayed = queue.size;
    let isFinished = isClosed;
    let error: Error | undefined;
    let stopListening = (): void => undefined;

    const subscriber: SubscriberType = {
        deliver(event) {
            const reader = waiting.shift();
            if (reader !== undefined) {
                reader.resolve({ done: false, value: event });
            } else if (queue.size - replayed >= maximumQueueSize) {
                error = new Error(
                    `${functionName}: a subscriber fell more than ${maximumQueueSize} events behind`,
                );
                leave();
            } else {
                queue.push(event);
            }
        },
        finish,
    };

    /** Stops taking events from the channel. */
    function leave(): void {
        isFinished = true;
        subscribers.delete(subscriber);
        release();
    }

    /** Stops listening to the signal once nothing is left for it to drop. */
    function release(): void {
        if (isFinished && queue.size === 0) stopListening();
    }

    /** Leaves the channel and ends every wait. */
    function finish(): void {
        leave();
        for (
            let reader = waiting.shift();
            reader !== undefined;
            reader = waiting.shift()
        ) {
            reader.resolve({ done: true, value: undefined });
        }
    }

    /** Ends the subscription and drops what is waiting. */
    function cancel(): void {
        queue.clear();
        error = undefined;
        finish();
    }

    if (!isFinished) subscribers.add(subscriber);
    stopListening = onAbort({ signal, listener: cancel });
    // A closed channel with nothing kept leaves nothing to listen for.
    release();

    return {
        hasMissedEvents,
        next() {
            const value = queue.shift();
            if (value !== undefined) {
                if (replayed > 0) replayed -= 1;
                release();
                return Promise.resolve({ done: false, value });
            }
            if (error !== undefined) {
                const failure = error;
                error = undefined;
                return Promise.reject(failure);
            }
            if (isFinished) {
                return Promise.resolve({ done: true, value: undefined });
            }

            return new Promise((resolve, reject) => {
                waiting.push({ resolve, reject });
            });
        },
        return() {
            cancel();

            return Promise.resolve({ done: true, value: undefined });
        },
        [Symbol.asyncIterator]() {
            return this;
        },
    };
}
