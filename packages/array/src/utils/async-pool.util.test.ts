import { describe, expect, it } from "vitest";
import { runPool } from "./async-pool.util.js";

describe("runPool", () => {
    it("waits for calls in flight when the answer is known without resolveWhenAnswerKnown", async () => {
        const settled: number[] = [];
        const outcomes = await runPool({
            functionName: "runPool",
            array: [0, 1, 2],
            concurrency: 1,
            stopOnError: true,
            isAnswerKnown: () => settled.length === 1,
            worker: (item) => {
                settled.push(item);

                return item;
            },
        });

        expect(settled).toEqual([0]);
        expect(outcomes).toEqual([{ status: "fulfilled", value: 0 }]);
    });
});
