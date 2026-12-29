import { toDelay } from "../utils/delay.util.js";
import type { GetBackoffDelayArgumentsType } from "./get-backoff-delay.type.js";

/**
 * Returns how long to wait before trying again, with exponential backoff.
 *
 * The delay is `baseDelay * factor ** (attempt - 1)`, capped at
 * `maximumDelay`, then spread by `jitter` and rounded to whole milliseconds.
 * An `attempt` below 1 counts as 1. A negative or `NaN` delay is `0`, and no
 * result is longer than a timer can wait (2147483647). Nothing throws.
 *
 * @example
 * getBackoffDelay({ attempt: 1, jitter: "none" }) // 500
 * getBackoffDelay({ attempt: 3, jitter: "none" }) // 2000
 * getBackoffDelay({ attempt: 3, random: () => 0.5 }) // 1000
 * getBackoffDelay({ attempt: 3, jitter: "equal", random: () => 0 }) // 1000
 * @see {@link retry} Retries a function with this delay between attempts.
 */
export function getBackoffDelay({
    attempt,
    baseDelay = 500,
    maximumDelay = 30_000,
    factor = 2,
    jitter = "full",
    random = Math.random,
}: GetBackoffDelayArgumentsType): number {
    const grown = baseDelay * factor ** (Math.max(1, attempt || 1) - 1);
    const delay = toDelay(Math.min(maximumDelay, grown));
    if (jitter === "none") return Math.round(delay);

    const fixed = jitter === "equal" ? delay / 2 : 0;

    return Math.round(toDelay(fixed + random() * (delay - fixed)));
}
