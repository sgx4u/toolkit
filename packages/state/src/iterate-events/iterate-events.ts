import { assertLimit } from "../utils/limit.util.js";
import type {
    IterateEmitterEventsArgumentsType,
    IterateEventsOptionsType,
    IterateTargetEventsArgumentsType,
} from "./iterate-events.type.js";

/**
 * Reads the events of an emitter or an `EventTarget` in a `for await` loop.
 *
 * An emitter gives its payloads, an `EventTarget` its events. It listens from
 * the moment of the call, not from the start of the loop, so nothing sent in
 * between is missed. Events that arrive faster than they are read wait in a
 * buffer of `maximumBuffered`; when it is full the oldest waiting event is
 * dropped, or the arriving one with `drop: "newest"`.
 *
 * The listener is removed when the signal aborts or the loop is left, and the
 * loop then ends without an error. A loop that is never started keeps
 * listening until the signal aborts. `clear` of an emitter removes the
 * listener without ending the loop, so end it with a signal.
 *
 * @throws A `RangeError` when `maximumBuffered` is not a positive integer or
 * `Infinity`.
 * @example
 * const emitter = createEventEmitter<{ tick: number }>();
 * const ticks = iterateEvents({ source: emitter, name: "tick" });
 * emitter.emit("tick", 1);
 * for await (const tick of ticks) {
 *     console.log(tick); // logs 1
 *     break;
 * }
 * @see {@link listenOnce} Only the next event.
 * @see {@link createEventEmitter} The emitter it reads.
 */
export function iterateEvents<
    Events extends object,
    Name extends keyof Events & string,
>(
    iterateArguments: IterateEmitterEventsArgumentsType<Events, Name>,
): AsyncIterableIterator<Events[Name]>;
export function iterateEvents<EventType extends Event = Event>(
    iterateArguments: IterateTargetEventsArgumentsType,
): AsyncIterableIterator<EventType>;
export function iterateEvents(
    iterateArguments: IterateEventsOptionsType & {
        source: unknown;
        name: string;
    },
): AsyncIterableIterator<unknown> {
    const {
        source,
        name,
        signal,
        maximumBuffered = 1000,
        drop = "oldest",
    } = iterateArguments;
    assertLimit({
        functionName: "iterateEvents",
        argument: "maximumBuffered",
        value: maximumBuffered,
    });
    let buffer: unknown[] = [];
    let head = 0;
    const readers: ((result: IteratorResult<unknown>) => void)[] = [];
    let isDone = signal?.aborted === true;
    /** Removes the listener; does nothing until there is one. */
    let stop = (): void => undefined;
    if (!isDone) {
        stop = subscribeSource(source, name, receive);
        signal?.addEventListener("abort", end, { once: true });
    }

    const iterator: AsyncIterableIterator<unknown> = {
        next: () => {
            if (head < buffer.length) {
                return Promise.resolve({ done: false, value: take() });
            }
            if (isDone) {
                return Promise.resolve({ done: true, value: undefined });
            }

            return new Promise((resolve) => {
                readers.push(resolve);
            });
        },
        return: () => {
            end();

            return Promise.resolve({ done: true, value: undefined });
        },
        [Symbol.asyncIterator]: () => iterator,
    };

    return iterator;

    /** Hands an event to a waiting reader, or keeps it in the buffer. */
    function receive(value: unknown): void {
        // An emit under way still calls a listener that was just removed.
        if (isDone) return;
        const reader = readers.shift();
        if (reader !== undefined) {
            reader({ done: false, value });
            return;
        }
        if (buffer.length - head >= maximumBuffered) {
            if (drop === "newest") return;
            take();
        }

        buffer.push(value);
    }

    /** Removes the oldest waiting event and returns it. */
    function take(): unknown {
        const value = buffer[head];
        buffer[head] = undefined;
        head += 1;
        // Cuts the read part off now and then, so that reading stays linear.
        if (head * 2 >= buffer.length) {
            buffer = buffer.slice(head);
            head = 0;
        }

        return value;
    }

    /** Stops listening and ends every waiting and later read. */
    function end(): void {
        if (isDone) return;
        isDone = true;
        stop();
        signal?.removeEventListener("abort", end);
        buffer = [];
        head = 0;
        for (const reader of readers.splice(0)) {
            reader({ done: true, value: undefined });
        }
    }
}

/** Listens to an emitter or an `EventTarget`, and returns the remover. */
function subscribeSource(
    source: unknown,
    name: string,
    receive: (value: unknown) => void,
): () => void {
    const target = source as EventTarget;
    if (typeof target.addEventListener === "function") {
        /** Passes an event of the target on. */
        const handleEvent = (event: Event): void => receive(event);
        target.addEventListener(name, handleEvent);

        return () => target.removeEventListener(name, handleEvent);
    }

    const emitter = source as {
        on: (name: string, listener: (value: unknown) => void) => () => void;
    };

    return emitter.on(name, receive);
}
