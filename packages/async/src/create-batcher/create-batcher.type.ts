export type CreateBatcherArgumentsType<Key, Value> = {
    /**
     * Loads several keys at once. It gets each key once and resolves with one
     * result for each key, in the same order. An `Error` in a place rejects
     * only the calls for that key.
     */
    loadMany: (keys: Key[]) => Promise<readonly (Value | Error)[]>;
    /**
     * How many milliseconds to collect keys, from the first call of a batch.
     *
     * @defaultValue 0, which collects the calls made in the same turn of the event loop
     */
    wait?: number;
    /**
     * The most keys of one `loadMany` call. A full batch is loaded at once.
     *
     * @defaultValue no limit
     */
    maximumSize?: number;
};

/** Loads one key, together with the keys asked for at about the same time. */
export type BatcherType<Key, Value> = (key: Key) => Promise<Value>;
