import { assertCount, assertPositive } from "../utils/assert.util.js";
import {
    dropOldUsage,
    fitsLimit,
    getTimeUntilFree,
} from "../utils/usage.util.js";
import type { UsageType } from "../utils/usage.util.js";
import type {
    CreateRateLimiterArgumentsType,
    RateLimiterType,
} from "./create-rate-limiter.type.js";

/**
 * Returns a limiter that answers at once whether a key may do something now.
 *
 * Use it on the receiving side: sign-in attempts per address, messages per
 * user, calls per API key. A key can use `limit` within any window of
 * `interval` milliseconds, so there is no moment at which twice the limit gets
 * through. A refused request costs nothing. Idle keys are forgotten without a
 * timer. It counts inside one process only, so behind several servers each has
 * its own count. A negative or `NaN` cost is `0`.
 *
 * @throws {@link RangeError} When `limit` or `maximumKeys` is not a positive integer or `Infinity`, or when `interval` is not above 0.
 * @example
 * const signIns = createRateLimiter({ limit: 5, interval: 60_000 });
 * signIns.consume({ key: "203.0.113.7" }) // { isAllowed: true, remaining: 4, retryAfter: 0 }
 * @see {@link createLimiter} Queues work of your own until it may start.
 */
export function createRateLimiter({
    limit,
    interval,
    maximumKeys = 100_000,
}: CreateRateLimiterArgumentsType): RateLimiterType {
    assertCount({
        functionName: "createRateLimiter",
        name: "limit",
        value: limit,
    });
    assertCount({
        functionName: "createRateLimiter",
        name: "maximumKeys",
        value: maximumKeys,
    });
    assertPositive({
        functionName: "createRateLimiter",
        name: "interval",
        value: interval,
    });

    // Two generations: a key moves to the current one when it is used, and the
    // older one is dropped as a whole. That needs no timer and no search. Each
    // holds `maximumKeys`, so as many keys in use are never dropped.
    let current = new Map<string, UsageType>();
    let older = new Map<string, UsageType>();
    let startedAt = performance.now();

    /**
     * Keeps a key that is in use, and drops the older keys when they are out of
     * the window or too many.
     */
    function remember(key: string, usage: UsageType, now: number): void {
        if (current.has(key)) return;

        if (now - startedAt >= interval || current.size >= maximumKeys) {
            older = current;
            current = new Map();
            startedAt = now;
        }

        current.set(key, usage);
    }

    return {
        consume({ key, cost = 1 }) {
            const now = performance.now();
            const amount = cost > 0 ? cost : 0;
            const usage = current.get(key) ??
                older.get(key) ?? { entries: [], goneCount: 0, used: 0 };
            dropOldUsage(usage, now - interval);
            const { entries, used } = usage;
            const remaining = limit - used;
            if (!fitsLimit({ used, cost: amount, limit })) {
                // A key that keeps asking is in use, so it is not forgotten.
                if (entries.length > 0) remember(key, usage, now);

                return {
                    isAllowed: false,
                    remaining: Math.max(0, remaining),
                    retryAfter: !fitsLimit({ used: 0, cost: amount, limit })
                        ? Number.POSITIVE_INFINITY
                        : getTimeUntilFree({
                              usage,
                              cost: amount,
                              limit,
                              windowStart: now - interval,
                          }),
                };
            }

            if (amount > 0 && limit !== Number.POSITIVE_INFINITY) {
                entries.push({ time: now, cost: amount });
                usage.used += amount;
                remember(key, usage, now);
            }

            return {
                isAllowed: true,
                remaining:
                    limit === Number.POSITIVE_INFINITY
                        ? limit
                        : Math.max(0, remaining - amount),
                retryAfter: 0,
            };
        },
        reset: (key) => {
            current.delete(key);
            older.delete(key);
        },
    };
}
