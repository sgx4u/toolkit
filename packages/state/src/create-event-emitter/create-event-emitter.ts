import {
    callListener,
    reportError,
    throwCollected,
} from "../utils/listener.util.js";
import type {
    CreateEventEmitterArgumentsType,
    EmitAsyncOptionsType,
    EventEmitterType,
} from "./create-event-emitter.type.js";

/** One listener as the emitter keeps it. */
type RegistrationType = {
    /** The function the caller gave, which `off` looks for. */
    listener: unknown;
    call: (name: string, payload: unknown) => unknown;
    order: number;
    isOnce: boolean;
    isUsed: boolean;
    /** Reports whether a `waitFor` ends with this event; else it stays. */
    accepts?: (payload: unknown) => boolean;
    /** Ends a `waitFor` that `clear` removes. */
    end?: () => void;
};

/**
 * Creates an emitter whose event names and payloads are checked by the types.
 *
 * `Events` maps each event name to its payload. Listeners, those of `onAny`
 * among them, run in the order they were added, on the list as it was when the
 * emit started: adding or removing one during an emit changes the next emit
 * only. A function added twice runs twice. A listener that throws does not
 * stop the others. No method needs a `this`.
 *
 * A listener may be async. `emit` does not wait for it: with `onError` its
 * rejection goes there, without it the rejection stays unhandled, which ends a
 * Node process. Use `onError` or `emitAsync` for async listeners.
 *
 * @throws From `emit`, what a listener threw, after every listener ran, when
 * there is no `onError`; several errors come as one `AggregateError`.
 * @example
 * type Events = { saved: { id: number }; closed: undefined };
 * const emitter = createEventEmitter<Events>();
 * const stop = emitter.on("saved", ({ id }) => console.log(id)); // logs 7
 * const eighth = emitter.waitFor("saved", { filter: ({ id }) => id === 8 });
 * emitter.emit("saved", { id: 7 });
 * emitter.emit("saved", { id: 8 }); // logs 8
 * (await eighth).id; // 8
 * emitter.emit("closed");
 * stop();
 * @see {@link iterateEvents} Reads events in a `for await` loop.
 * @see {@link listenOnce} The next event of an `EventTarget`.
 */
export function createEventEmitter<Events extends object>({
    onError,
}: CreateEventEmitterArgumentsType = {}): EventEmitterType<Events> {
    const named = new Map<string, Set<RegistrationType>>();
    const any = new Set<RegistrationType>();
    let order = 0;

    const emitter: EventEmitterType<Events> = {
        on: (name, listener) => add(name, createRegistration(listener, false)),
        once: (name, listener) => add(name, createRegistration(listener, true)),
        off: (name, listener) => {
            for (const registration of named.get(name) ?? []) {
                if (registration.listener === listener) {
                    remove(name, registration);
                }
            }
        },
        onAny: (listener) => {
            const registration: RegistrationType = {
                listener,
                call: (name, payload) =>
                    listener({ name, payload } as Parameters<
                        typeof listener
                    >[0]),
                order: (order += 1),
                isOnce: false,
                isUsed: false,
            };
            any.add(registration);

            return () => {
                any.delete(registration);
            };
        },
        emit: (name, ...rest) => {
            const payload = rest[0];
            const errors: unknown[] = [];
            const handle = onError && toErrorHandler(name, payload);
            for (const registration of listRegistrations(name)) {
                if (!claim(name, payload, registration)) continue;
                callListener({
                    call: () => registration.call(name, payload),
                    onError: handle,
                    errors,
                });
            }

            throwCollected(errors);
        },
        emitAsync: async (name, ...rest) => {
            const [payload, options] = rest as [unknown, EmitAsyncOptionsType?];
            // A `once` listener is spent before the first one runs, so that a
            // later emit cannot reach it while it waits for its turn.
            const calls = listRegistrations(name)
                .filter((registration) => claim(name, payload, registration))
                .map((registration) => () => registration.call(name, payload));
            const failures = await runCalls(calls, options?.isSeries === true);
            const errors: unknown[] = [];
            const handle = onError && toErrorHandler(name, payload);
            for (const error of failures) {
                reportError({ error, onError: handle, errors });
            }

            throwCollected(errors);
        },
        waitFor: (name, { filter, signal } = {}) =>
            new Promise((resolve, reject) => {
                signal?.throwIfAborted();
                const registration = createRegistration((payload) => {
                    resolve(payload as Events[typeof name]);
                }, true);
                /** Rejects the wait with the reason of `signal`. */
                const handleAbort = (): void => {
                    remove(name, registration);
                    reject(signal?.reason);
                };
                /** Lets go of `signal`, which may outlive the wait. */
                const leaveSignal = (): void =>
                    signal?.removeEventListener("abort", handleAbort);
                registration.end = () => {
                    leaveSignal();
                    // An emit that is running still gives this wait its
                    // event, so the rejection comes after it.
                    queueMicrotask(() =>
                        reject(
                            new DOMException(
                                "createEventEmitter: clear ended the wait",
                                "AbortError",
                            ),
                        ),
                    );
                };
                registration.accepts = (payload) => {
                    try {
                        if (filter && !filter(payload as Events[typeof name])) {
                            return false;
                        }

                        leaveSignal();

                        return true;
                    } catch (error) {
                        leaveSignal();
                        remove(name, registration);
                        reject(error);

                        return false;
                    }
                };
                add(name, registration);
                signal?.addEventListener("abort", handleAbort, { once: true });
            }),
        listenerCount: (name) => {
            if (name !== undefined) return named.get(name)?.size ?? 0;

            return Array.from(named.values()).reduce(
                (total, registrations) => total + registrations.size,
                any.size,
            );
        },
        clear: (name) => {
            const names =
                name === undefined ? Array.from(named.keys()) : [name];
            const removed = names.flatMap((key) =>
                Array.from(named.get(key) ?? []),
            );
            for (const key of names) named.delete(key);
            if (name === undefined) any.clear();
            for (const registration of removed) registration.end?.();
        },
    };

    return emitter;

    /** Keeps a registration under `name` and returns its remover. */
    function add(name: string, registration: RegistrationType): () => void {
        const registrations = named.get(name) ?? new Set();
        named.set(name, registrations.add(registration));

        return () => remove(name, registration);
    }

    /** Wraps a listener of one event name. */
    function createRegistration(
        listener: (payload: never) => unknown,
        isOnce: boolean,
    ): RegistrationType {
        return {
            listener,
            call: (_name, payload) => listener(payload as never),
            order: (order += 1),
            isOnce,
            isUsed: false,
        };
    }

    /** Forgets a registration, and the name when it was the last. */
    function remove(name: string, registration: RegistrationType): void {
        const registrations = named.get(name);
        registrations?.delete(registration);
        if (registrations?.size === 0) named.delete(name);
    }

    /** The listeners of one emit, in the order they were added. */
    function listRegistrations(name: string): RegistrationType[] {
        const own = Array.from(named.get(name) ?? []);
        if (any.size === 0) return own;

        return [...own, ...any].sort((left, right) => left.order - right.order);
    }

    /** Reports whether a listener may still run, and spends a `once` one. */
    function claim(
        name: string,
        payload: unknown,
        registration: RegistrationType,
    ): boolean {
        if (!registration.isOnce) return true;
        if (registration.isUsed) return false;
        if (registration.accepts?.(payload) === false) return false;
        registration.isUsed = true;
        remove(name, registration);

        return true;
    }

    /** Gives `onError` the event that a listener failed on. */
    function toErrorHandler(
        name: string,
        payload: unknown,
    ): (error: unknown) => void {
        return (error) => onError?.(error, { name, payload });
    }
}

/** Runs the calls together or one by one, and returns what failed. */
async function runCalls(
    calls: (() => unknown)[],
    isSeries: boolean,
): Promise<unknown[]> {
    const failures: unknown[] = [];
    if (isSeries) {
        for (const call of calls) {
            try {
                await call();
            } catch (error) {
                failures.push(error);
            }
        }

        return failures;
    }

    const results = await Promise.allSettled(
        calls.map((call) => new Promise((resolve) => resolve(call()))),
    );
    for (const result of results) {
        if (result.status === "rejected") failures.push(result.reason);
    }

    return failures;
}
