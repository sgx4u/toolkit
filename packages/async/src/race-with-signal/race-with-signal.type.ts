export type RaceWithSignalArgumentsType<Value> = {
    /** The work to wait for. It keeps running after an abort. */
    promise: Promise<Value>;
    /** Ends the wait: the call rejects with the abort reason. */
    signal: AbortSignal;
};
