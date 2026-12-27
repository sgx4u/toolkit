import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CircuitOpenError } from "../circuit-open-error/circuit-open-error.js";
import { raceWithSignal } from "../race-with-signal/race-with-signal.js";
import { createDeferred } from "../utils/deferred.util.js";
import { createCircuitBreaker } from "./create-circuit-breaker.js";

const down = new Error("down");
const failing = async (): Promise<never> => {
    throw down;
};
const working = async (): Promise<string> => "ok";

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe("createCircuitBreaker", () => {
    it("opens after failures in a row, tries once and closes", async () => {
        const states: string[] = [];
        const breaker = createCircuitBreaker({
            failureThreshold: 2,
            openDuration: 1000,
            onStateChange: (state) => states.push(state),
        });
        await expect(breaker.run(failing)).rejects.toBe(down);
        await expect(breaker.run(working)).resolves.toBe("ok");
        await expect(breaker.run(failing)).rejects.toBe(down);
        expect(breaker.getState()).toBe("closed");
        await expect(breaker.run(failing)).rejects.toBe(down);
        expect(breaker.getState()).toBe("open");

        vi.advanceTimersByTime(400);
        const call = vi.fn(working);
        const refused = await breaker.run(call).catch((error) => error);
        expect(refused).toBeInstanceOf(CircuitOpenError);
        expect(refused.retryAfter).toBeCloseTo(600);
        expect(call).not.toHaveBeenCalled();

        vi.advanceTimersByTime(700);
        const trial = breaker.run(working);
        await expect(breaker.run(call)).rejects.toMatchObject({
            retryAfter: 0,
        });
        await expect(trial).resolves.toBe("ok");
        expect(breaker.getState()).toBe("closed");
        expect(states).toEqual(["open", "half-open", "closed"]);
    });

    it("waits again when the trial fails", async () => {
        const breaker = createCircuitBreaker({
            failureThreshold: 1,
            openDuration: 1000,
        });
        await breaker.run(failing).catch(() => undefined);
        vi.advanceTimersByTime(1000);
        await expect(breaker.run(failing)).rejects.toBe(down);
        vi.advanceTimersByTime(999);
        await expect(breaker.run(working)).rejects.toBeInstanceOf(
            CircuitOpenError,
        );
        vi.advanceTimersByTime(1);
        await expect(breaker.run(working)).resolves.toBe("ok");
    });

    it("does not count an abort, and lets the next call be the trial", async () => {
        const breaker = createCircuitBreaker({
            failureThreshold: 1,
            openDuration: 1000,
        });
        const abort = async (): Promise<never> => {
            throw new DOMException("stop", "AbortError");
        };
        await breaker.run(abort).catch(() => undefined);
        expect(breaker.getState()).toBe("closed");
        await breaker.run(failing).catch(() => undefined);
        vi.advanceTimersByTime(1000);
        await breaker.run(abort).catch(() => undefined);
        await expect(breaker.run(working)).resolves.toBe("ok");
        expect(breaker.getState()).toBe("closed");
    });

    it("counts an abort with a reason that is not an AbortError", async () => {
        const breaker = createCircuitBreaker({ failureThreshold: 1 });
        const controller = new AbortController();
        const call = breaker.run(() =>
            raceWithSignal({
                promise: new Promise<never>(() => undefined),
                signal: controller.signal,
            }),
        );
        controller.abort("user left");

        await expect(call).rejects.toBe("user left");
        expect(breaker.getState()).toBe("open");
    });

    it("tells that an aborted trial opens the circuit again", async () => {
        const states: string[] = [];
        const breaker = createCircuitBreaker({
            failureThreshold: 1,
            openDuration: 1000,
            onStateChange: (state) => states.push(state),
        });
        await breaker.run(failing).catch(() => undefined);
        vi.advanceTimersByTime(1000);
        await breaker
            .run(async () => {
                throw new DOMException("stop", "AbortError");
            })
            .catch(() => undefined);

        expect(breaker.getState()).toBe("open");
        expect(states).toEqual(["open", "half-open", "open"]);
    });

    it("counts a call as failed when isFailure throws", async () => {
        const broken = new TypeError("no response");
        const breaker = createCircuitBreaker({
            failureThreshold: 1,
            openDuration: 1000,
            isFailure: () => {
                throw broken;
            },
        });
        await expect(breaker.run(failing)).rejects.toBe(broken);
        expect(breaker.getState()).toBe("open");

        vi.advanceTimersByTime(1000);
        await expect(breaker.run(failing)).rejects.toBe(broken);
        expect(breaker.getState()).toBe("open");

        vi.advanceTimersByTime(1000);
        await expect(breaker.run(working)).resolves.toBe("ok");
    });

    it("reads an error that is not a failure as an answer", async () => {
        const breaker = createCircuitBreaker({
            failureThreshold: 2,
            isFailure: (error) => error === down,
        });
        const notFound = (): never => {
            throw new Error("404");
        };
        await breaker.run(failing).catch(() => undefined);
        await expect(breaker.run(notFound)).rejects.toThrow("404");
        await breaker.run(failing).catch(() => undefined);
        expect(breaker.getState()).toBe("closed");
    });

    it("ignores the end of a call from before the change", async () => {
        const breaker = createCircuitBreaker({ failureThreshold: 1 });
        let finish = (_value: string): void => undefined;
        const pending = breaker.run(
            () =>
                new Promise<string>((resolve) => {
                    finish = resolve;
                }),
        );
        await breaker.run(failing).catch(() => undefined);
        finish("late");
        await expect(pending).resolves.toBe("late");
        expect(breaker.getState()).toBe("open");

        breaker.reset();
        expect(breaker.getState()).toBe("closed");
        await expect(breaker.run(working)).resolves.toBe("ok");
    });

    it("refuses a threshold and a wait it cannot use", () => {
        expect(() => createCircuitBreaker({ failureThreshold: 0 })).toThrow(
            "createCircuitBreaker: failureThreshold must be a positive integer",
        );
        expect(() => createCircuitBreaker({ openDuration: 0 })).toThrow(
            "createCircuitBreaker: openDuration must be above 0",
        );
    });

    it("counts no call from before the circuit opened during a trial", async () => {
        const breaker = createCircuitBreaker({
            failureThreshold: 1,
            openDuration: 1000,
        });
        const works = createDeferred<string>();
        const fails = createDeferred<string>();
        const trialEnd = createDeferred<string>();
        const lateSuccess = breaker.run(() => works.promise);
        const lateFailure = breaker.run(() => fails.promise);
        await breaker.run(failing).catch(() => undefined);
        vi.advanceTimersByTime(1000);
        const trial = breaker.run(() => trialEnd.promise);

        works.resolve("late");
        await lateSuccess;
        expect(breaker.getState()).toBe("half-open");
        fails.reject(down);
        await expect(lateFailure).rejects.toBe(down);
        expect(breaker.getState()).toBe("half-open");
        trialEnd.resolve("ok");
        await trial;
        expect(breaker.getState()).toBe("closed");
    });

    it("counts failures that end after a call that worked", async () => {
        const breaker = createCircuitBreaker({ failureThreshold: 2 });
        const calls = [1, 2].map(() => createDeferred<string>());
        const results = Promise.allSettled(
            calls.map(({ promise }) => breaker.run(() => promise)),
        );
        await breaker.run(working);
        for (const { reject } of calls) reject(down);
        await results;

        expect(breaker.getState()).toBe("open");
    });

    it("opens again after one failed trial, whatever the threshold", async () => {
        const breaker = createCircuitBreaker({
            failureThreshold: 2,
            openDuration: 1000,
        });
        for (const _call of [1, 2]) {
            await breaker.run(failing).catch(() => undefined);
        }
        vi.advanceTimersByTime(1000);
        await breaker.run(failing).catch(() => undefined);

        expect(breaker.getState()).toBe("open");
    });

    it("forgets the failures on reset, and reports no state it was in", async () => {
        const onStateChange = vi.fn();
        const breaker = createCircuitBreaker({
            failureThreshold: 2,
            onStateChange,
        });
        await breaker.run(failing).catch(() => undefined);
        breaker.reset();
        await breaker.run(failing).catch(() => undefined);

        expect(breaker.getState()).toBe("closed");
        expect(onStateChange).not.toHaveBeenCalled();
    });
});
