import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";

const runCli = vi.hoisted(() => vi.fn(async () => 2 as const));

vi.mock("../run-cli/run-cli.js", () => ({ runCli }));

afterEach(() => {
    process.exitCode = undefined;
});

describe("codemap bin", () => {
    it("runs runCli with the process arguments and streams on load, and sets the exit code", async () => {
        const originalArgv = process.argv;
        process.argv = ["node", "codemap", "check", "--strict"];
        try {
            const { runBin } = await import("./bin.js");
            await vi.waitFor(() => {
                expect(process.exitCode).toBe(2);
            });
            expect(runCli).toHaveBeenCalledWith({
                argv: ["check", "--strict"],
                stdout: process.stdout,
                stderr: process.stderr,
                cwd: process.cwd(),
                env: process.env,
            });

            runCli.mockResolvedValueOnce(0 as never);
            await runBin();
            expect(process.exitCode).toBe(0);
        } finally {
            process.argv = originalArgv;
        }
    });

    it("ignores a closed pipe on both streams, and no other error", async () => {
        const { runBin } = await import("./bin.js");
        await runBin();
        for (const stream of [process.stdout, process.stderr]) {
            const closed = Object.assign(new Error("pipe"), { code: "EPIPE" });
            expect(() => stream.emit("error", closed)).not.toThrow();
            expect(() => stream.emit("error", new Error("disk"))).toThrow(
                "disk",
            );
            stream.removeAllListeners("error");
        }
    });
});
