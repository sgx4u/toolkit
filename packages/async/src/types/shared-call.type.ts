/** A function of one input whose calls with the same key share their work. */
export type SharedCallType<Input, Result> = {
    /** Returns the result for the input. */
    (input: Input): Promise<Result>;
    /**
     * Forgets the key of this input, such as after its data was saved. The
     * next call starts again. Callers who already wait still get the old
     * answer. True when there was something to forget.
     */
    delete: (input: Input) => boolean;
    /** Forgets every key. */
    clear: () => void;
};
