/** The calls that are running, one for each key. */
export type InFlightType<Result> = {
    /**
     * Returns the running call of the key, or starts one. `keep` gets the
     * result, unless the call was dropped while it ran.
     */
    run: (call: {
        key: unknown;
        load: () => Result | PromiseLike<Result>;
        keep?: (result: Result) => void;
    }) => Promise<Result>;
    /** Whether a call of the key is running. */
    has: (key: unknown) => boolean;
    /** Drops the running call of the key, so the next one starts again. */
    delete: (key: unknown) => boolean;
    /** Drops every running call. */
    clear: () => void;
};

/** Returns a register that makes calls with the same key share one promise. */
export function createInFlight<Result>(): InFlightType<Result> {
    const calls = new Map<unknown, Promise<Result>>();

    /** Removes a settled call. False when it was dropped before it settled. */
    function finish(key: unknown, call: Promise<Result>): boolean {
        if (calls.get(key) !== call) return false;

        return calls.delete(key);
    }

    return {
        run({ key, load, keep }) {
            const running = calls.get(key);
            if (running) return running;

            // The executor starts the load at once and turns a throw into a
            // rejection.
            const call: Promise<Result> = new Promise<Result>((resolve) => {
                resolve(load());
            }).then(
                (result) => {
                    if (finish(key, call)) keep?.(result);

                    return result;
                },
                (error: unknown) => {
                    finish(key, call);
                    throw error;
                },
            );
            calls.set(key, call);

            return call;
        },
        has: (key) => calls.has(key),
        delete: (key) => calls.delete(key),
        clear: () => calls.clear(),
    };
}
