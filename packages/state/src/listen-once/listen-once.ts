import type { ListenOnceArgumentsType } from "./listen-once.type.js";

/**
 * Resolves with the next event of a type that an `EventTarget` sends.
 *
 * With `filter` it waits for the next event that passes, and with
 * `rejectNames` it gives up when one of those events comes first. It listens
 * from the moment of the call, so an event sent before is missed. Every
 * listener is removed when the promise settles. Without a signal, the promise
 * stays pending when neither an event that passes nor one of `rejectNames`
 * comes.
 *
 * @throws As a rejection: the reason of `signal`, the failure that an event of
 * `rejectNames` stands for, or what `filter` threw.
 * @example
 * const target = new EventTarget();
 * const opened = listenOnce({ target, name: "open", rejectNames: ["error"] });
 * target.dispatchEvent(new Event("open"));
 * (await opened).type; // "open"
 * @example
 * const worker = new EventTarget();
 * const reply = listenOnce<CustomEvent<{ id: number }>>({
 *     target: worker,
 *     name: "message",
 *     filter: ({ detail }) => detail.id === 2,
 * });
 * worker.dispatchEvent(new CustomEvent("message", { detail: { id: 1 } }));
 * worker.dispatchEvent(new CustomEvent("message", { detail: { id: 2 } }));
 * (await reply).detail.id; // 2
 * @see {@link iterateEvents} Every event, not only the next.
 * @see {@link createEventEmitter} Typed events, with `waitFor`.
 */
export function listenOnce<EventType extends Event = Event>({
    target,
    name,
    filter,
    rejectNames = [],
    signal,
}: ListenOnceArgumentsType<EventType>): Promise<EventType> {
    return new Promise((resolve, reject) => {
        signal?.throwIfAborted();
        const failureNames = rejectNames.filter((type) => type !== name);
        /** Removes every listener of this wait. */
        const stop = (): void => {
            target.removeEventListener(name, handleEvent);
            for (const type of failureNames) {
                target.removeEventListener(type, handleFailure);
            }

            signal?.removeEventListener("abort", handleAbort);
        };
        /** Resolves the wait with an event that passes `filter`. */
        const handleEvent = (event: Event): void => {
            try {
                if (filter !== undefined && !filter(event as EventType)) return;
                stop();
                resolve(event as EventType);
            } catch (error) {
                stop();
                reject(error);
            }
        };
        /** Rejects the wait for an event of `rejectNames`. */
        const handleFailure = (event: Event): void => {
            stop();
            reject(toFailure(event, name));
        };
        /** Rejects the wait with the reason of `signal`. */
        const handleAbort = (): void => {
            stop();
            reject(signal?.reason);
        };
        target.addEventListener(name, handleEvent);
        for (const type of failureNames) {
            target.addEventListener(type, handleFailure);
        }

        signal?.addEventListener("abort", handleAbort, { once: true });
    });
}

/** The `Error` that a failing event carries, or a new one caused by it. */
function toFailure(event: Event, name: string): Error {
    const { error } = event as Event & { error?: unknown };
    if (error instanceof Error) return error;

    return new Error(
        `listenOnce: a "${event.type}" event came while waiting for "${name}"`,
        { cause: event },
    );
}
