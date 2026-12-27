import type { GetBackoffDelayArgumentsType } from "../get-backoff-delay/get-backoff-delay.type.js";

/** What each attempt receives. */
export type RetryContextType = {
    /** The attempt, counted from 1. */
    attempt: number;
    /** The `signal` of the call, to stop the work of the attempt. */
    signal?: AbortSignal | undefined;
};

/** What `onRetry` receives before a wait. */
export type RetryEventType = {
    /** What the failed attempt rejected with. */
    error: unknown;
    /** The attempt that failed, counted from 1. */
    attempt: number;
    /** Milliseconds `retry` waits before the next attempt. */
    delay: number;
};

/** Arguments for {@link retry}. */
export type RetryArgumentsType<Value> = Omit<
    GetBackoffDelayArgumentsType,
    "attempt"
> & {
    /** One attempt. */
    run: (context: RetryContextType) => Promise<Value>;
    /**
     * How many times `run` is called at most, the first call included. A
     * positive integer, or `Infinity` for no limit.
     *
     * @defaultValue 3
     */
    maximumAttempts?: number;
    /**
     * Returns whether this failure is worth another attempt.
     *
     * @defaultValue every failure is retried
     */
    shouldRetry?: (
        error: unknown,
        attempt: number,
    ) => boolean | Promise<boolean>;
    /**
     * Returns the milliseconds to wait for this failure, such as from a
     * `Retry-After` header. It replaces the backoff delay and `maximumDelay`
     * does not cap it. `undefined` keeps the backoff delay.
     */
    getDelay?: (error: unknown, attempt: number) => number | undefined;
    /**
     * Called before each wait. An error it throws ends the retries. A promise
     * it returns is not awaited, and its rejection is ignored.
     */
    onRetry?: (event: RetryEventType) => void;
    /** Stops the retries: the call rejects with the abort reason. */
    signal?: AbortSignal | undefined;
};
