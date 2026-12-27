/** The longest delay a timer takes: a longer one would fire at once. */
const maximumTimerDelay = 2_147_483_647;

/**
 * Reads a delay in milliseconds: `NaN` and a negative number are `0`, and
 * the result is at most the longest delay a timer takes.
 *
 * @example
 * toDelay(-5) // 0
 * toDelay(Infinity) // 2147483647
 */
export function toDelay(milliseconds: number): number {
    if (!(milliseconds > 0)) return 0;

    return Math.min(milliseconds, maximumTimerDelay);
}
