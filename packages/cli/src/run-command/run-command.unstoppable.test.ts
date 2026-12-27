import { ChildProcess } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import { runCommand } from "./run-command.js";

// Neither the tree nor the program itself can be ended.
vi.mock("../utils/process-tree.util.js", () => ({
    stopProcessTree: () => Promise.reject(new Error("no access")),
}));

describe("runCommand with a program that cannot be ended", () => {
    it("leaves it behind 1 second after the attempt", async () => {
        vi.spyOn(ChildProcess.prototype, "kill").mockReturnValue(false);
        const start = performance.now();

        // The program ends on its own, so that nothing is left running.
        const result = await runCommand({
            command: process.execPath,
            arguments: ["-e", "setTimeout(() => {}, 4000)"],
            timeout: 100,
        });

        const duration = performance.now() - start;
        expect(result).toMatchObject({
            reason: "timeout",
            exitCode: undefined,
            isOutputComplete: false,
        });
        expect(duration).toBeGreaterThanOrEqual(1000);
        expect(duration).toBeLessThan(3500);
    }, 15_000);
});
