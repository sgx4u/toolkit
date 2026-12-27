export type OnAbortArgumentsType = {
    /** The signal to listen to. `undefined` never aborts. */
    signal: AbortSignal | undefined;
    /** Called once with the abort reason. */
    listener: (reason: unknown) => void;
};
