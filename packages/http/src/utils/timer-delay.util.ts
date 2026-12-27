/** The longest delay a timer takes: a longer one would fire at once. */
const maximumTimerDelay = 2_147_483_647;

/**
 * Shortens a duration to what a timer can wait.
 *
 * @example
 * toTimerDelay(Infinity) // 2147483647
 */
export function toTimerDelay(milliseconds: number): number {
    return Math.min(milliseconds, maximumTimerDelay);
}
