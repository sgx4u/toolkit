/** The function itself, typed as given, that can be made to run again. */
export type OnceType<Run> = Run & {
    /** Forgets the result, so that the next call runs again. */
    reset: () => void;
};
