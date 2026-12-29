import { callListener, reportError, throwCollected } from "./listener.util.js";
import { waitForValue } from "./wait-for.util.js";
import type {
    ReadableValueType,
    ValueListenerType,
} from "../types/observable.type.js";

/** How one value is read, compared and reported. */
type ChannelArgumentsType<Value> = {
    read: () => Value;
    isEqual: (value: Value, nextValue: Value) => boolean;
    onError: ((error: unknown) => void) | undefined;
    /** Runs when the first listener or dependent arrives; returns the undo. */
    connect?: () => () => void;
};

/** One subscribed listener and the value it last heard of. */
type EntryType<Value> = {
    listener: ValueListenerType<Value>;
    heard: Value;
};

/** The listeners of one value, and the computed values built on it. */
export type ChannelType<Value> = Pick<
    ReadableValueType<Value>,
    "subscribe" | "waitFor"
> & {
    /** Passes every mark on to `mark` of a dependent; returns the undo. */
    watch: (mark: (stamp: number) => void) => () => void;
    mark: (stamp: number) => void;
    deliver: (errors: unknown[]) => void;
};

/** What a computed value needs of the channel of a source. */
type WatchableType = Pick<ChannelType<never>, "watch">;

/** What the queue needs of a changed channel. */
type DeliverableType = Pick<ChannelType<never>, "deliver">;

/** How often one value may notify before its listeners count as a loop. */
const MAXIMUM_ROUNDS = 10_000;

const pending = new Set<DeliverableType>();
const channels = new WeakMap<object, WatchableType>();
let depth = 0;
let isDelivering = false;
let version = 0;

/**
 * Creates the listeners of one value. A listener hears of a change only when
 * the value differs from the one it last heard of, or else from the one the
 * value had when it subscribed. Listeners that joined at different times can
 * have heard different values.
 */
export function createChannel<Value>({
    read,
    isEqual,
    onError,
    connect,
}: ChannelArgumentsType<Value>): ChannelType<Value> {
    const listeners = new Set<EntryType<Value>>();
    const dependents = new Set<(stamp: number) => void>();
    let disconnect: (() => void) | undefined;
    let markedStamp = 0;

    const channel: ChannelType<Value> = {
        subscribe: (listener) => {
            open();
            let heard: Value;
            try {
                heard = read();
            } catch (error) {
                close();
                throw error;
            }

            const entry = { listener, heard };
            listeners.add(entry);

            return () => {
                if (listeners.delete(entry)) close();
            };
        },
        waitFor: (predicate, signal) =>
            waitForValue({
                read,
                subscribe: channel.subscribe,
                predicate,
                signal,
            }),
        watch: (mark) => {
            open();
            dependents.add(mark);

            return () => {
                if (dependents.delete(mark)) close();
            };
        },
        mark: (stamp) => {
            if (markedStamp === stamp) return;
            markedStamp = stamp;
            if (listeners.size > 0) pending.add(channel);
            for (const mark of dependents) mark(stamp);
        },
        deliver: (errors) => {
            if (listeners.size === 0) return;
            let value: Value;
            let outdated: EntryType<Value>[];
            try {
                value = read();
                outdated = Array.from(listeners).filter(
                    (entry) => !isEqual(entry.heard, value),
                );
            } catch (error) {
                reportError({ error, onError, errors });
                return;
            }

            for (const entry of outdated) {
                const previousValue = entry.heard;
                entry.heard = value;
                callListener({
                    call: () => entry.listener(value, previousValue),
                    onError,
                    errors,
                });
            }
        },
    };

    return channel;

    /** Connects to the sources when nothing used this channel before. */
    function open(): void {
        if (listeners.size === 0 && dependents.size === 0) {
            disconnect = connect?.();
        }
    }

    /** Lets go of the sources when nothing uses this channel. */
    function close(): void {
        if (listeners.size > 0 || dependents.size > 0) return;
        disconnect?.();
        disconnect = undefined;
    }
}

/** Records that the value of `channel` may have changed. */
export function markChanged<Value>(channel: ChannelType<Value>): void {
    version += 1;
    channel.mark(version);
}

/** A number that grows with every change of any value. */
export function getVersion(): number {
    return version;
}

/** Remembers which channel belongs to a public object. */
export function registerSource(source: object, channel: WatchableType): void {
    channels.set(source, channel);
}

/** Returns the channel of a public object of this package. */
export function getSourceChannel(source: object): WatchableType {
    const channel = channels.get(source);
    if (channel === undefined) {
        throw new TypeError(
            "createComputedValue: sources must be values, stores or state machines of this package",
        );
    }

    return channel;
}

/**
 * Runs `run` and tells listeners about its changes once it has ended. Inside
 * another batch or a listener the outer call tells them.
 */
export function runBatch<Result>(run: () => Result): Result {
    const errors: unknown[] = [];
    let result: Result | undefined;
    depth += 1;
    try {
        result = run();
    } catch (error) {
        errors.push(error);
    }

    depth -= 1;
    deliverPending(errors);
    throwCollected(errors);

    return result as Result;
}

/** Tells the listeners of every changed value, in the order of the changes. */
function deliverPending(errors: unknown[]): void {
    if (depth > 0 || isDelivering) return;
    isDelivering = true;
    const rounds = new Map<DeliverableType, number>();
    // A value that a listener changes is added again, and the loop sees it.
    for (const channel of pending) {
        pending.delete(channel);
        const round = (rounds.get(channel) ?? 0) + 1;
        if (round > MAXIMUM_ROUNDS) {
            errors.push(
                new Error(
                    `Listeners changed a value ${MAXIMUM_ROUNDS} times in a row`,
                ),
            );
            pending.clear();
            break;
        }

        rounds.set(channel, round);
        channel.deliver(errors);
    }

    isDelivering = false;
}
