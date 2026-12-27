/** What the work of a locked call receives. */
export type FileLockContextType = {
    /**
     * Aborts when the lock is lost, with a `FileLockError`, or when the
     * `signal` of the call aborts, with its reason.
     */
    signal: AbortSignal;
};

/** Arguments for {@link withFileLock}. */
export type WithFileLockArgumentsType<Value> = {
    /**
     * The file the lock stands for. It need not exist, but its folder must.
     * Symbolic links are followed, so a link and its file share one lock.
     */
    path: string;
    /** The work to do while the lock is held. */
    run: (context: FileLockContextType) => Promise<Value>;
    /**
     * How many milliseconds to wait for the lock, from 0 to 2147483647. `0`
     * does not wait.
     *
     * @defaultValue 30000
     */
    timeout?: number;
    /**
     * After how many milliseconds without a sign of life a lock counts as left
     * behind, from 2000 to 2147483647. A holder gives the sign four times in
     * that time. Use the same value everywhere one file is locked.
     *
     * @defaultValue 10000
     */
    staleAfter?: number;
    /**
     * Ends the wait for the lock: the call rejects with the abort reason.
     * During `run` it only aborts the signal `run` receives.
     */
    signal?: AbortSignal;
};
