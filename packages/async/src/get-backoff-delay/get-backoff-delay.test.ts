import { describe, expect, it } from "vitest";
import { getBackoffDelay } from "./get-backoff-delay.js";

describe("getBackoffDelay", () => {
    it.each([
        [1, 500],
        [2, 1000],
        [3, 2000],
        [10, 30_000],
    ])("waits for attempt %d: %d ms without jitter", (attempt, expected) => {
        expect(getBackoffDelay({ attempt, jitter: "none" })).toBe(expected);
    });

    it("spreads the delay by jitter", () => {
        expect(getBackoffDelay({ attempt: 3, random: () => 0.5 })).toBe(1000);
        expect(
            getBackoffDelay({ attempt: 3, jitter: "equal", random: () => 0 }),
        ).toBe(1000);
        expect(
            getBackoffDelay({ attempt: 3, jitter: "equal", random: () => 1 }),
        ).toBe(2000);
    });

    it("uses the base delay, factor and cap given", () => {
        const input = Object.freeze({
            attempt: 3,
            baseDelay: 100,
            factor: 3,
            maximumDelay: 800,
            jitter: "none" as const,
        });
        expect(getBackoffDelay(input)).toBe(800);
    });

    it.each([{ attempt: 0 }, { attempt: Number.NaN }, { attempt: -3 }])(
        "counts attempt $attempt as the first",
        ({ attempt }) => {
            expect(getBackoffDelay({ attempt, jitter: "none" })).toBe(500);
        },
    );

    it("clamps bad and huge delays", () => {
        const none = "none" as const;
        expect(
            getBackoffDelay({ attempt: 2, baseDelay: -1, jitter: none }),
        ).toBe(0);
        expect(
            getBackoffDelay({ attempt: 2, factor: Number.NaN, jitter: none }),
        ).toBe(0);
        expect(
            getBackoffDelay({
                attempt: 5000,
                maximumDelay: Number.POSITIVE_INFINITY,
                jitter: none,
            }),
        ).toBe(2_147_483_647);
        expect(getBackoffDelay({ attempt: 1, random: () => Number.NaN })).toBe(
            0,
        );
    });
});
