import { readFileSync } from "node:fs";
import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CliCommandType } from "../command-registry/command-registry.js";
import type { RunCliOptionsType } from "../../index.js";
import { runCli } from "../../index.js";

const registry = vi.hoisted((): CliCommandType[] => []);

vi.mock("../command-registry/command-registry.js", () => ({
    commandRegistry: registry,
}));

const packageVersion = (
    JSON.parse(
        readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
    ) as { version: string }
).version;

function createStreams(): {
    stdout: { text: string; write: (text: string) => void };
    stderr: { text: string; write: (text: string) => void };
} {
    const stdout = {
        text: "",
        write(text: string): void {
            stdout.text += text;
        },
    };
    const stderr = {
        text: "",
        write(text: string): void {
            stderr.text += text;
        },
    };
    return { stdout, stderr };
}

function command(
    name: string,
    run: CliCommandType["run"] = async () => 0,
): CliCommandType {
    return { name, description: `Runs ${name}.`, run };
}

afterEach(() => {
    registry.length = 0;
    vi.restoreAllMocks();
});

describe("runCli", () => {
    it.each(["--version", "-v"])(
        "prints the package.json version for %s and resolves to 0",
        async (flag) => {
            const { stdout, stderr } = createStreams();
            const code = await runCli({ argv: [flag], stdout, stderr });
            expect(code).toBe(0);
            expect(stdout.text).toBe(`${packageVersion}\n`);
            expect(stderr.text).toBe("");
        },
    );

    it.each([["--help"], ["-h"], []])(
        "prints usage and the registered commands for %j and resolves to 0",
        async (...argv: string[]) => {
            registry.push(command("update"), command("docs-check"));
            const { stdout, stderr } = createStreams();
            const code = await runCli({ argv, stdout, stderr });
            expect(code).toBe(0);
            expect(stderr.text).toBe("");
            expect(stdout.text).toContain("Usage: codemap <command>");
            expect(stdout.text).toContain("  update      Runs update.\n");
            expect(stdout.text).toContain("  docs-check  Runs docs-check.\n");
            expect(stdout.text).toContain("--version");
            expect(stdout.text).not.toContain("(none yet)");
        },
    );

    it("says no commands are registered yet when the registry is empty", async () => {
        const { stdout, stderr } = createStreams();
        await runCli({ argv: [], stdout, stderr });
        expect(stdout.text).toContain("Commands:\n  (none yet)\n");
    });

    it.each(["nope", "--nope", "-x"])(
        "prints an error and usage to stderr for %s and resolves to 2",
        async (name) => {
            registry.push(command("update"));
            const { stdout, stderr } = createStreams();
            const code = await runCli({ argv: [name, "a"], stdout, stderr });
            expect(code).toBe(2);
            expect(stdout.text).toBe("");
            expect(stderr.text).toMatch(
                new RegExp(
                    `^codemap: unknown command "${name}"\\.\\n\\nUsage:`,
                ),
            );
            expect(stderr.text).toContain("  update  Runs update.\n");
        },
    );

    it("runs the named command with the remaining arguments and resolves to its code", async () => {
        const run = vi.fn<CliCommandType["run"]>(async () => 1);
        registry.push(command("update"), command("check", run));
        const { stdout, stderr } = createStreams();
        const code = await runCli({
            argv: ["check", "--strict", "x"],
            stdout,
            stderr,
        });
        expect(code).toBe(1);
        expect(run).toHaveBeenCalledOnce();
        expect(run).toHaveBeenCalledWith({
            argv: ["--strict", "x"],
            stdout,
            stderr,
        });
    });

    it("lets a command's error reach the caller", async () => {
        registry.push(
            command("update", async () => {
                throw new Error("boom");
            }),
        );
        const { stdout, stderr } = createStreams();
        await expect(
            runCli({ argv: ["update"], stdout, stderr }),
        ).rejects.toThrow("boom");
    });

    it("never exits the process or writes to its streams", async () => {
        const exit = vi.spyOn(process, "exit").mockImplementation(() => {
            throw new Error("process.exit was called");
        });
        const realStdout = vi.spyOn(process.stdout, "write");
        const realStderr = vi.spyOn(process.stderr, "write");
        const { stdout, stderr } = createStreams();
        for (const argv of [[], ["--version"], ["unknown"]]) {
            await runCli({ argv, stdout, stderr });
        }
        expect(exit).not.toHaveBeenCalled();
        expect(realStdout).not.toHaveBeenCalled();
        expect(realStderr).not.toHaveBeenCalled();
    });

    it("does not read the process arguments", async () => {
        const originalArgv = process.argv;
        process.argv = ["node", "codemap", "--version"];
        try {
            const { stdout, stderr } = createStreams();
            const code = await runCli({ argv: ["nope"], stdout, stderr });
            expect(code).toBe(2);
            expect(stdout.text).toBe("");
        } finally {
            process.argv = originalArgv;
        }
    });

    it.each([
        [
            "argv is not an array",
            { argv: "--help" },
            "argv must be an array of strings.",
        ],
        [
            "argv holds a non-string",
            { argv: [1] },
            "argv must be an array of strings.",
        ],
        [
            "stdout has no write method",
            { stdout: {} },
            "stdout must have a write method.",
        ],
        [
            "stderr is missing",
            { stderr: undefined },
            "stderr must have a write method.",
        ],
    ])("throws a TypeError when %s", async (_label, override, message) => {
        const options = {
            ...createStreams(),
            argv: [],
            ...override,
        } as unknown as RunCliOptionsType;
        await expect(runCli(options)).rejects.toThrow(new TypeError(message));
    });
});
