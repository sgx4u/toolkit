export type SleepArgumentsType = {
    /** How many milliseconds to wait. */
    duration: number;
    /** Stops the wait: the call rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};
