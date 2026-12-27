/** How random the wait is. */
export type JitterType = "none" | "full" | "equal";

/** Arguments for {@link getBackoffDelay}. */
export type GetBackoffDelayArgumentsType = {
    /** The attempt that failed, counted from 1. */
    attempt: number;
    /**
     * Milliseconds to wait after the first failed attempt, before jitter.
     *
     * @defaultValue 500
     */
    baseDelay?: number;
    /**
     * The longest wait in milliseconds.
     *
     * @defaultValue 30000
     */
    maximumDelay?: number;
    /**
     * What the wait is multiplied by after each further attempt.
     *
     * @defaultValue 2
     */
    factor?: number;
    /**
     * `"full"` waits from 0 to the delay, `"equal"` from half of it to all of
     * it, and `"none"` exactly the delay.
     *
     * @defaultValue "full"
     */
    jitter?: JitterType;
    /**
     * Returns a number from 0 to 1, used for the jitter.
     *
     * @defaultValue Math.random
     */
    random?: () => number;
};
