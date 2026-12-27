import { describe, expect, it, vi } from "vitest";
import { createSemaphore } from "./create-semaphore.js";
import { sleep } from "../sleep/sleep.js";

describe("createSemaphore", () => {
    it("works through a long line fast", async () => {
        const semaphore = createSemaphore({ permits: 1 });
        const started = performance.now();

        await Promise.all(
            Array.from({ length: 200_000 }, () =>
                semaphore.runExclusive({ run: async () => 1 }),
            ),
        );

        expect(performance.now() - started).toBeLessThan(3000);
    }, 30_000);

    it("never has more holders than permits, and serves in order", async () => {
        const semaphore = createSemaphore({ permits: 2 });
        const started: number[] = [];
        let active = 0;
        let mostActive = 0;

        await Promise.all(
            [1, 2, 3, 4, 5].map((id) =>
                semaphore.runExclusive({
                    run: async () => {
                        started.push(id);
                        active += 1;
                        mostActive = Math.max(mostActive, active);
                        await sleep(2);
                        active -= 1;
                    },
                }),
            ),
        );

        expect(started).toEqual([1, 2, 3, 4, 5]);
        expect(mostActive).toBe(2);
        expect(semaphore.isLocked()).toBe(false);
    });

    it("gives the permit back when the work fails", async () => {
        const semaphore = createSemaphore({ permits: 1 });

        await expect(
            semaphore.runExclusive({
                run: () => {
                    throw new Error("bad");
                },
            }),
        ).rejects.toThrow("bad");
        expect(semaphore.isLocked()).toBe(false);
    });

    it("counts a release once", async () => {
        const semaphore = createSemaphore({ permits: 1 });
        const release = await semaphore.acquire();
        expect(semaphore.isLocked()).toBe(true);
        release();
        release();
        const first = await semaphore.acquire();
        const second = vi.fn();
        void semaphore.acquire().then(second);
        await Promise.resolve();

        expect(second).not.toHaveBeenCalled();
        first();
        await vi.waitFor(() => expect(second).toHaveBeenCalledOnce());
    });

    it("lets a waiting caller leave the line", async () => {
        const semaphore = createSemaphore({ permits: 1 });
        const release = await semaphore.acquire();
        const controller = new AbortController();
        const aborted = semaphore.acquire({ signal: controller.signal });
        const next = semaphore.acquire();
        controller.abort("left");

        await expect(aborted).rejects.toBe("left");
        release();
        await expect(next).resolves.toBeTypeOf("function");
    });

    it("keeps the permit of a holder whose signal aborts later", async () => {
        const semaphore = createSemaphore({ permits: 1 });
        const controller = new AbortController();
        const release = await semaphore.acquire({ signal: controller.signal });
        controller.abort();

        expect(semaphore.isLocked()).toBe(true);
        release();
        expect(semaphore.isLocked()).toBe(false);
    });

    it("rejects at once for a signal that has aborted", async () => {
        const semaphore = createSemaphore({ permits: 1 });

        await expect(
            semaphore.acquire({ signal: AbortSignal.abort("early") }),
        ).rejects.toBe("early");
        expect(semaphore.isLocked()).toBe(false);
    });

    it.each([0, -1, 1.5, Number.NaN])("throws for permits %s", (permits) => {
        expect(() => createSemaphore({ permits })).toThrow(
            new RangeError(
                `createSemaphore: permits must be a positive integer or Infinity, received ${permits}`,
            ),
        );
    });

    it("gives no permit to a caller whose signal has aborted", async () => {
        const semaphore = createSemaphore({ permits: 1 });
        const controller = new AbortController();
        const release = await semaphore.acquire();
        controller.signal.addEventListener("abort", release);
        const run = vi.fn();
        const waiting = semaphore.runExclusive({
            run,
            signal: controller.signal,
        });

        controller.abort("stopped");

        await expect(waiting).rejects.toBe("stopped");
        expect(run).not.toHaveBeenCalled();
        expect(semaphore.isLocked()).toBe(false);
    });

    it("leaves no listener on a signal once it has the permit", async () => {
        const semaphore = createSemaphore({ permits: 1 });
        const { signal } = new AbortController();
        const remove = vi.spyOn(signal, "removeEventListener");
        const release = await semaphore.acquire();
        const next = semaphore.acquire({ signal });
        release();
        await next;

        expect(remove).toHaveBeenCalledOnce();
    });
});
