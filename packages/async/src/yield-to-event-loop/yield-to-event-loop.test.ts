import { afterEach, describe, expect, it, vi } from "vitest";
import { yieldToEventLoop } from "./yield-to-event-loop.js";

describe("yieldToEventLoop", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("lets a timer that is due run first", async () => {
        vi.stubGlobal("scheduler", undefined);
        const order: string[] = [];
        setTimeout(() => order.push("timer"), 0);

        await Promise.resolve();
        order.push("microtask");
        await yieldToEventLoop();
        order.push("after");

        expect(order).toEqual(["microtask", "timer", "after"]);
    });

    it("uses scheduler.yield where the platform has it", async () => {
        const schedulerYield = vi.fn(async () => undefined);
        vi.stubGlobal("scheduler", { yield: schedulerYield });

        await yieldToEventLoop();

        expect(schedulerYield).toHaveBeenCalledOnce();
    });
});
