/** What a cleanup is given. */
export type ShutdownContextType = {
    /** The signal that started the shutdown. */
    reason: NodeJS.Signals;
    /**
     * Aborts when the `timeout` of this cleanup has passed. Its `reason` is a
     * `TimeoutError` `DOMException`.
     */
    signal: AbortSignal;
};

/** What to do before the program ends. */
export type OnShutdownArgumentsType = {
    /**
     * The cleanup. A promise it returns is waited for. A cleanup that never
     * gives control back, such as an endless loop, cannot be stopped.
     */
    run: (context: ShutdownContextType) => Promise<void> | void;
    /**
     * The signals that start the shutdown: any but `SIGKILL` and `SIGSTOP`,
     * which no program can listen for. A shutdown started by the signal of
     * another call runs this cleanup too.
     *
     * @defaultValue `["SIGINT", "SIGTERM", "SIGHUP"]`
     */
    signals?: readonly NodeJS.Signals[];
    /**
     * How long the cleanup may take, in milliseconds: above 0 and at most
     * 2147483647.
     *
     * @defaultValue `10000`
     */
    timeout?: number;
    /**
     * Called with what `run` threw or rejected with, or with the
     * `TimeoutError` when the time passed. The program exits with code 1
     * afterwards. It is not waited for.
     *
     * @defaultValue `console.error`
     */
    onError?: (error: unknown) => void;
};
