import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRateLimiter } from "./create-rate-limiter.js";

describe("createRateLimiter", () => {
    it("never allows a full key again when the interval is Infinity", () => {
        const limiter = createRateLimiter({
            limit: 1,
            interval: Number.POSITIVE_INFINITY,
        });
        limiter.consume({ key: "a" });

        expect(limiter.consume({ key: "a" }).retryAfter).toBe(
            Number.POSITIVE_INFINITY,
        );
    });

    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("allows limit requests in a window and says when to try again", () => {
        const limiter = createRateLimiter({ limit: 2, interval: 1000 });

        expect(limiter.consume({ key: "a" })).toEqual({
            isAllowed: true,
            remaining: 1,
            retryAfter: 0,
        });
        vi.advanceTimersByTime(300);
        expect(limiter.consume({ key: "a" }).remaining).toBe(0);
        vi.advanceTimersByTime(300);
        expect(limiter.consume({ key: "a" })).toEqual({
            isAllowed: false,
            remaining: 0,
            retryAfter: 400,
        });
        vi.advanceTimersByTime(399);
        expect(limiter.consume({ key: "a" }).isAllowed).toBe(false);
        vi.advanceTimersByTime(1);
        expect(limiter.consume({ key: "a" }).isAllowed).toBe(true);
    });

    it("never allows more than the limit in any window", () => {
        const limiter = createRateLimiter({ limit: 3, interval: 100 });
        const allowedAt: number[] = [];
        for (let time = 0; time < 1000; time += 7) {
            if (limiter.consume({ key: "a" }).isAllowed) allowedAt.push(time);
            vi.advanceTimersByTime(7);
        }

        for (const start of allowedAt) {
            const inWindow = allowedAt.filter(
                (time) => time >= start && time < start + 100,
            );
            expect(inWindow.length).toBeLessThanOrEqual(3);
        }
        expect(allowedAt.length).toBeGreaterThan(25);
    });

    it("counts each key on its own and forgets one on reset", () => {
        const limiter = createRateLimiter({ limit: 1, interval: 1000 });
        limiter.consume({ key: "a" });

        expect(limiter.consume({ key: "b" }).isAllowed).toBe(true);
        expect(limiter.consume({ key: "a" }).isAllowed).toBe(false);
        limiter.reset("a");
        expect(limiter.consume({ key: "a" }).isAllowed).toBe(true);
    });

    it("counts a cost, and waits for enough of it to leave the window", () => {
        const limiter = createRateLimiter({ limit: 10, interval: 1000 });
        limiter.consume({ key: "a", cost: 4 });
        vi.advanceTimersByTime(100);
        limiter.consume({ key: "a", cost: 5 });

        expect(limiter.consume({ key: "a", cost: 5 })).toEqual({
            isAllowed: false,
            remaining: 1,
            retryAfter: 900,
        });
        expect(limiter.consume({ key: "a", cost: 6 }).retryAfter).toBe(1000);
        expect(limiter.consume({ key: "a", cost: 1 }).isAllowed).toBe(true);
    });

    it("never allows a cost above the limit", () => {
        const limiter = createRateLimiter({ limit: 2, interval: 1000 });

        expect(limiter.consume({ key: "a", cost: 3 })).toEqual({
            isAllowed: false,
            remaining: 2,
            retryAfter: Number.POSITIVE_INFINITY,
        });
    });

    it("forgets the key used longest ago when there are too many", () => {
        const limiter = createRateLimiter({
            limit: 1,
            interval: 1000,
            maximumKeys: 2,
        });
        for (const key of ["a", "b", "c", "d", "e"]) limiter.consume({ key });

        expect(limiter.consume({ key: "d" }).isAllowed).toBe(false);
        expect(limiter.consume({ key: "e" }).isAllowed).toBe(false);
        expect(limiter.consume({ key: "a" }).isAllowed).toBe(true);
    });

    it.each([1, 4, 100])(
        "forgets none of %i keys in use when that is maximumKeys",
        (maximumKeys) => {
            const limiter = createRateLimiter({
                limit: 1,
                interval: 1000,
                maximumKeys,
            });
            let allowed = 0;
            for (let round = 0; round < 3; round += 1) {
                for (let id = 0; id < maximumKeys; id += 1) {
                    allowed += Number(
                        limiter.consume({ key: `k${id}` }).isAllowed,
                    );
                }
            }

            expect(allowed).toBe(maximumKeys);
        },
    );

    it("takes a cost that rounds to just above the limit", () => {
        const limiter = createRateLimiter({ limit: 3, interval: 1000 });
        let cost = 0;
        for (let index = 0; index < 30; index += 1) cost += 0.1;
        limiter.consume({ key: "a" });

        expect(limiter.consume({ key: "a", cost }).retryAfter).toBe(1000);
        vi.advanceTimersByTime(1000);
        expect(limiter.consume({ key: "a", cost }).isAllowed).toBe(true);
    });

    it("answers fast for many keys", () => {
        vi.useRealTimers();
        const limiter = createRateLimiter({ limit: 5, interval: 60_000 });
        const started = performance.now();
        for (let id = 0; id < 200_000; id += 1) {
            limiter.consume({ key: `key ${id}` });
        }

        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("answers fast for a key at a high limit", () => {
        vi.useRealTimers();
        let time = 0;
        const clock = vi
            .spyOn(performance, "now")
            .mockImplementation(() => time);
        const limit = 100_000;
        const limiter = createRateLimiter({ limit, interval: limit });
        const started = process.hrtime.bigint();
        // Past the limit, each request makes one old one leave the window.
        for (time = 1; time <= limit * 1.5; time += 1) {
            limiter.consume({ key: "a" });
        }
        const elapsed = Number(process.hrtime.bigint() - started) / 1e6;
        clock.mockRestore();

        expect(elapsed).toBeLessThan(2000);
    });

    it.each([
        [
            { limit: 0, interval: 5 },
            "limit must be a positive integer or Infinity, received 0",
        ],
        [{ limit: 1, interval: 0 }, "interval must be above 0, received 0"],
        [
            { limit: 1, interval: Number.NaN },
            "interval must be above 0, received NaN",
        ],
        [
            { limit: 1, interval: 5, maximumKeys: 0 },
            "maximumKeys must be a positive integer or Infinity, received 0",
        ],
    ])("throws for %o", (options, message) => {
        expect(() => createRateLimiter(options)).toThrow(
            new RangeError(`createRateLimiter: ${message}`),
        );
    });

    it("counts in a window longer than a timer takes", () => {
        const day = 86_400_000;
        const limiter = createRateLimiter({ limit: 1, interval: 30 * day });
        limiter.consume({ key: "a" });

        const { isAllowed, retryAfter } = limiter.consume({ key: "a" });

        expect(isAllowed).toBe(false);
        expect(retryAfter).toBeGreaterThan(29 * day);
    });

    it("says when a request within the limit fits, for every fraction", () => {
        for (let percent = 1; percent < 100; percent += 1) {
            const limiter = createRateLimiter({ limit: 1, interval: 60_000 });
            limiter.consume({ key: "a", cost: percent / 100 });

            const { retryAfter } = limiter.consume({ key: "a", cost: 1 });

            expect(retryAfter).toBeGreaterThan(50_000);
            expect(retryAfter).toBeLessThanOrEqual(60_000);
        }
    });

    it.each([2, 4, 5, 8, 10, 20])(
        "lets %i equal parts of the limit through",
        (parts) => {
            const limiter = createRateLimiter({ limit: 1, interval: 60_000 });
            const answers = Array.from({ length: parts + 1 }, () =>
                limiter.consume({ key: "a", cost: 1 / parts }),
            );

            expect(answers.map(({ isAllowed }) => isAllowed)).toEqual([
                ...Array.from({ length: parts }, () => true),
                false,
            ]);
        },
    );

    it("never reports less than nothing left", () => {
        const limiter = createRateLimiter({ limit: 1, interval: 1000 });
        for (let index = 0; index < 20; index += 1) {
            limiter.consume({ key: "a", cost: 0.05 });
        }

        expect(limiter.consume({ key: "a" }).remaining).toBe(0);
    });

    it("has everything left without a limit", () => {
        const limiter = createRateLimiter({
            limit: Number.POSITIVE_INFINITY,
            interval: 1000,
        });

        expect(
            limiter.consume({ key: "a", cost: Number.POSITIVE_INFINITY }),
        ).toEqual({
            isAllowed: true,
            remaining: Number.POSITIVE_INFINITY,
            retryAfter: 0,
        });
    });

    it("counts a negative or NaN cost as 0", () => {
        const limiter = createRateLimiter({ limit: 2, interval: 1000 });

        for (const cost of [-1, Number.NaN, 0]) {
            expect(limiter.consume({ key: "a", cost })).toEqual({
                isAllowed: true,
                remaining: 2,
                retryAfter: 0,
            });
        }
    });

    it("says when a fractional cost fits", () => {
        vi.useFakeTimers({ toFake: ["performance"] });
        const limiter = createRateLimiter({ limit: 1, interval: 60_000 });
        for (let index = 0; index < 3; index += 1) {
            limiter.consume({ key: "a", cost: 0.1 });
            if (index < 2) vi.advanceTimersByTime(10_000);
        }
        expect(limiter.consume({ key: "a", cost: 0.8 }).retryAfter).toBe(
            40_000,
        );
        vi.useRealTimers();
    });

    it("does not forget a key that keeps asking", () => {
        const limiter = createRateLimiter({
            limit: 1,
            interval: 60_000,
            maximumKeys: 4,
        });
        limiter.consume({ key: "bad" });
        for (let index = 0; index < 20; index += 1) {
            limiter.consume({ key: `k${index}` });
            expect(limiter.consume({ key: "bad" }).isAllowed).toBe(false);
        }
    });

    it("lets no whole unit past a large limit", () => {
        const limiter = createRateLimiter({ limit: 1e9, interval: 60_000 });

        expect(limiter.consume({ key: "a", cost: 1e9 + 1 })).toEqual({
            isAllowed: false,
            remaining: 1e9,
            retryAfter: Number.POSITIVE_INFINITY,
        });
        expect(limiter.consume({ key: "a", cost: 1e9 }).isAllowed).toBe(true);
        expect(limiter.consume({ key: "a" })).toEqual({
            isAllowed: false,
            remaining: 0,
            retryAfter: 60_000,
        });
    });

    it("remembers every key of a new interval", () => {
        const limiter = createRateLimiter({ limit: 1, interval: 1000 });
        vi.advanceTimersByTime(1000);
        for (const key of ["a", "b", "c"]) limiter.consume({ key });

        expect(limiter.consume({ key: "a" }).isAllowed).toBe(false);
    });

    it("forgets a key on reset that was not used for a while", () => {
        const limiter = createRateLimiter({
            limit: 1,
            interval: 1000,
            maximumKeys: 1,
        });
        for (const key of ["a", "b"]) limiter.consume({ key });
        limiter.reset("a");

        expect(limiter.consume({ key: "a" }).isAllowed).toBe(true);
    });
});
