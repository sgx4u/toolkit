import { describe, expect, it } from "vitest";
import { createMutex } from "./create-mutex.js";
import { sleep } from "../sleep/sleep.js";

describe("createMutex", () => {
    it("keeps a read and a write together", async () => {
        const mutex = createMutex();
        let balance = 0;
        const add = (): Promise<void> =>
            mutex.runExclusive({
                run: async () => {
                    const read = balance;
                    await sleep(1);
                    balance = read + 1;
                },
            });

        await Promise.all([add(), add(), add()]);

        expect(balance).toBe(3);
        expect(mutex.isLocked()).toBe(false);
    });
});
