import { spawn } from "node:child_process";
import { closeSync, openSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runCommand } from "./run-command.js";

vi.mock("node:child_process", { spy: true });
vi.mock("node:fs", { spy: true });

afterEach(() => {
    vi.restoreAllMocks();
});

// Ctrl+C reaches a command only when it shares the console, which it does
// when Windows is not told to hide its window.
describe.runIf(process.platform === "win32")(
    "runCommand and the console on Windows",
    () => {
        it.each([
            ["shares the console of this process", false],
            ["hides the window when this process has no console", true],
        ])("%s", async (_name, windowsHide) => {
            // What opening `CONOUT$` does with and without a console.
            vi.mocked(closeSync).mockImplementation(() => undefined);
            vi.mocked(openSync).mockImplementation(() => {
                if (!windowsHide) return -1;
                throw Object.assign(new Error("EBADF"), { code: "EBADF" });
            });

            await runCommand({
                command: process.execPath,
                arguments: ["-e", ""],
            });

            expect(spawn).toHaveBeenLastCalledWith(
                expect.any(String),
                ["-e", ""],
                expect.objectContaining({ windowsHide }),
            );
        });
    },
);
