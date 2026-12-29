import { runUntilAbort } from "./abort.util.js";
import { toDelay } from "./delay.util.js";

/**
 * Waits `delay` milliseconds, or rejects with the reason when `signal` aborts.
 * The timer and the listener are cleared either way.
 */
export async function wait(
    delay: number,
    signal: AbortSignal | undefined,
): Promise<void> {
    let left = delay;
    do {
        // A timer takes 24.8 days at most, so a longer wait is several.
        const step = toDelay(left);
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
            await runUntilAbort(
                () =>
                    new Promise<void>((resolve) => {
                        timer = setTimeout(resolve, step);
                    }),
                signal,
            );
        } finally {
            clearTimeout(timer);
        }

        left -= step;
    } while (left > 0);
}
