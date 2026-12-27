import { describe, expect, it } from "vitest";
import { createLatestRunner } from "./create-latest-runner.js";
import { sleep } from "../sleep/sleep.js";

describe("createLatestRunner", () => {
    it("resolves the newest call and calls off the older one", async () => {
        const signals: AbortSignal[] = [];
        const runner = createLatestRunner({
            run: async (duration: number, signal) => {
                signals.push(signal);
                await sleep(duration);
                return duration;
            },
        });
        const first = runner.run(20);
        const second = runner.run(1);

        await expect(first).rejects.toMatchObject({ name: "AbortError" });
        await expect(second).resolves.toBe(1);
        expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
    });

    it("keeps the result of a call that has finished", async () => {
        const runner = createLatestRunner({
            run: async (value: string) => value,
        });

        await expect(runner.run("a")).resolves.toBe("a");
        await expect(runner.run("b")).resolves.toBe("b");
    });

    it("cancels the running call and can run again", async () => {
        const runner = createLatestRunner({
            run: (value: string, signal) =>
                sleep({ duration: 5, signal }).then(() => value),
        });
        const stopped = runner.run("a");
        runner.cancel();

        await expect(stopped).rejects.toMatchObject({ name: "AbortError" });
        await expect(runner.run("b")).resolves.toBe("b");
    });

    it("rejects with the error of the work", async () => {
        const runner = createLatestRunner({
            run: async (_input: undefined) => {
                throw new Error("bad");
            },
        });

        await expect(runner.run(undefined)).rejects.toThrow("bad");
    });

    it("says whether a newer call or cancel ended a call", async () => {
        const runner = createLatestRunner({ run: () => sleep(20) });
        const first = runner.run(undefined);
        const second = runner.run(undefined);
        runner.cancel();

        await expect(first).rejects.toThrow("A newer call replaced this one.");
        await expect(second).rejects.toThrow("The call was cancelled.");
    });
});
