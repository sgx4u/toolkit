/** What was used and when, oldest first, and the sum of it. */
export type UsageType = {
    entries: { time: number; cost: number }[];
    /** How many entries at the start are too old and count no more. */
    goneCount: number;
    used: number;
};

/** Takes out what was used at `windowStart` or before. */
export function dropOldUsage(usage: UsageType, windowStart: number): void {
    const { entries } = usage;
    let oldest: (typeof entries)[number] | undefined;
    while ((oldest = entries[usage.goneCount]) && oldest.time <= windowStart) {
        usage.used -= oldest.cost;
        usage.goneCount += 1;
    }

    // Removed in groups: at a high limit nearly every call finds one old entry,
    // and removing it from the start of a long list moves all the others.
    if (usage.goneCount * 2 >= entries.length) {
        entries.splice(0, usage.goneCount);
        usage.goneCount = 0;
    }
    // Starting again at 0 keeps fractions from drifting.
    if (entries.length === 0) usage.used = 0;
}

/**
 * Whether a cost fits beside what is used already. Fractions such as 20 times
 * 0.05 add up to just above their sum, so a rounding error still fits.
 */
export function fitsLimit({
    used,
    cost,
    limit,
}: {
    used: number;
    cost: number;
    limit: number;
}): boolean {
    return used + cost <= limit + getRoundingSlack(limit);
}

/**
 * Milliseconds until enough uses have left the window for a cost that does not
 * fit now. A sum just below what is missing is enough, as `fitsLimit` takes a
 * cost just above the limit.
 */
export function getTimeUntilFree({
    usage,
    cost: wanted,
    limit,
    windowStart,
}: {
    usage: UsageType;
    cost: number;
    limit: number;
    windowStart: number;
}): number {
    const enough = usage.used + wanted - limit - getRoundingSlack(limit);
    let place = usage.goneCount;
    let freed = 0;
    let last = windowStart;
    while (freed < enough && place < usage.entries.length) {
        const { time, cost } = usage.entries[place]!;
        freed += cost;
        last = time;
        place += 1;
    }

    return Math.ceil(last - windowStart);
}

/**
 * How far above the limit still counts as a rounding error. It stays far below
 * 1, so whole costs never pass a large limit.
 */
export function getRoundingSlack(limit: number): number {
    return Math.min(limit * 1e-9, 0.001);
}
