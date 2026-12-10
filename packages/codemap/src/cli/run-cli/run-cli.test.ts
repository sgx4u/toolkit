import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import type { CliCommandType } from "../command-registry/command-registry.js";
import type { RunCliOptionsType } from "../../index.js";
import { CodemapConfigError, loadConfig, runCli } from "../../index.js";

const registry = vi.hoisted((): CliCommandType[] => []);

vi.mock("../command-registry/command-registry.js", () => ({
    commandRegistry: registry,
}));

const packageVersion = (
    JSON.parse(
        readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
    ) as { version: string }
).version;

const workingDirectory = mkdtempSync(path.join(tmpdir(), "codemap-cli-"));

afterAll(() => {
    rmSync(workingDirectory, { recursive: true, force: true });
});

type CollectorType = { text: string; write: (text: string) => void };

function createOptions(argv: string[]): {
    argv: string[];
    stdout: CollectorType;
    stderr: CollectorType;
    cwd: string;
} {
    const stdout: CollectorType = {
        text: "",
        write(text: string): void {
            stdout.text += text;
        },
    };
    const stderr: CollectorType = {
        text: "",
        write(text: string): void {
            stderr.text += text;
        },
    };
    return { argv, stdout, stderr, cwd: workingDirectory };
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
            const options = createOptions([flag]);
            const code = await runCli(options);
            expect(code).toBe(0);
            expect(options.stdout.text).toBe(`${packageVersion}\n`);
            expect(options.stderr.text).toBe("");
        },
    );

    it.each([["--help"], ["-h"], [], ["--config", "x.json"]])(
        "prints usage and the registered commands for %j and resolves to 0",
        async (...argv: string[]) => {
            registry.push(command("update"), command("docs-check"));
            const options = createOptions(argv);
            const code = await runCli(options);
            expect(code).toBe(0);
            expect(options.stderr.text).toBe("");
            expect(options.stdout.text).toContain(
                "Usage: codemap [--config <path>] <command>",
            );
            expect(options.stdout.text).toContain(
                "  update      Runs update.\n",
            );
            expect(options.stdout.text).toContain(
                "  docs-check  Runs docs-check.\n",
            );
            expect(options.stdout.text).toContain(
                "--config <path>  Config file (default: docs/graph/codemap.config.json)",
            );
            expect(options.stdout.text).not.toContain("(none yet)");
        },
    );

    it("says no commands are registered yet when the registry is empty", async () => {
        const options = createOptions([]);
        await runCli(options);
        expect(options.stdout.text).toContain("Commands:\n  (none yet)\n");
    });

    it.each(["nope", "--nope", "-x"])(
        "prints an error and usage to stderr for %s and resolves to 2",
        async (name) => {
            registry.push(command("update"));
            const options = createOptions([name, "a"]);
            const code = await runCli(options);
            expect(code).toBe(2);
            expect(options.stdout.text).toBe("");
            expect(options.stderr.text).toMatch(
                new RegExp(
                    `^codemap: unknown command "${name}"\\.\\n\\nUsage:`,
                ),
            );
            expect(options.stderr.text).toContain("  update  Runs update.\n");
        },
    );

    it("runs the named command with the remaining arguments and resolves to its code", async () => {
        const run = vi.fn<CliCommandType["run"]>(async () => 1);
        registry.push(command("update"), command("check", run));
        const options = createOptions(["check", "--strict", "x"]);
        const code = await runCli(options);
        expect(code).toBe(1);
        expect(run).toHaveBeenCalledOnce();
        expect(run).toHaveBeenCalledWith({
            argv: ["--strict", "x"],
            stdout: options.stdout,
            stderr: options.stderr,
            cwd: workingDirectory,
            configPath: path.join(
                workingDirectory,
                "docs",
                "graph",
                "codemap.config.json",
            ),
        });
    });

    it.each([
        [["--config", "custom/codemap.json", "check"]],
        [["check", "--config", "custom/codemap.json"]],
        [["--config=custom/codemap.json", "check"]],
    ])(
        "passes --config resolved against cwd to the command for %j",
        async (argv) => {
            const run = vi.fn<CliCommandType["run"]>(async () => 0);
            registry.push(command("check", run));
            await runCli(createOptions(argv));
            expect(run.mock.calls[0]?.[0].configPath).toBe(
                path.join(workingDirectory, "custom", "codemap.json"),
            );
            expect(run.mock.calls[0]?.[0].argv).toEqual([]);
        },
    );

    it.each([
        [["check", "--config"], "--config needs a file path."],
        [["--config=", "check"], "--config needs a file path."],
        [["--config", "--help"], "--config needs a file path."],
        [
            ["--config", "a.json", "--config", "b.json", "check"],
            "--config is given more than once.",
        ],
    ])("rejects %j with exit 2", async (argv, message) => {
        const run = vi.fn<CliCommandType["run"]>(async () => 0);
        registry.push(command("check", run));
        const options = createOptions(argv);
        const code = await runCli(options);
        expect(code).toBe(2);
        expect(options.stderr.text).toMatch(new RegExp(`^codemap: ${message}`));
        expect(run).not.toHaveBeenCalled();
    });

    it("exits 2 naming the path when a command's config file is missing", async () => {
        registry.push(
            command("update", async (context) => {
                await loadConfig({ configPath: context.configPath });
                return 0;
            }),
        );
        const options = createOptions(["--config", "missing.json", "update"]);
        const code = await runCli(options);
        expect(code).toBe(2);
        expect(options.stdout.text).toBe("");
        expect(options.stderr.text).toBe(
            `codemap: Cannot read config ${path.join(workingDirectory, "missing.json")}: the file does not exist.\n`,
        );
    });

    it("prints every issue of an invalid config and exits 2", async () => {
        registry.push(
            command("check", async () => {
                throw new CodemapConfigError(
                    "Config /x.json is invalid:\n  schema: must be 1",
                    {
                        configPath: "/x.json",
                        issues: [{ path: "schema", message: "must be 1" }],
                    },
                );
            }),
        );
        const options = createOptions(["check"]);
        expect(await runCli(options)).toBe(2);
        expect(options.stderr.text).toBe(
            "codemap: Config /x.json is invalid:\n  schema: must be 1\n",
        );
    });

    it("lets any other command error reach the caller", async () => {
        registry.push(
            command("update", async () => {
                throw new Error("boom");
            }),
        );
        await expect(runCli(createOptions(["update"]))).rejects.toThrow("boom");
    });

    it("never exits the process or writes to its streams", async () => {
        const exit = vi.spyOn(process, "exit").mockImplementation(() => {
            throw new Error("process.exit was called");
        });
        const realStdout = vi.spyOn(process.stdout, "write");
        const realStderr = vi.spyOn(process.stderr, "write");
        for (const argv of [[], ["--version"], ["unknown"], ["--config"]]) {
            await runCli(createOptions(argv));
        }
        expect(exit).not.toHaveBeenCalled();
        expect(realStdout).not.toHaveBeenCalled();
        expect(realStderr).not.toHaveBeenCalled();
    });

    it("does not read the process arguments or working folder", async () => {
        const run = vi.fn<CliCommandType["run"]>(async () => 0);
        registry.push(command("check", run));
        const originalArgv = process.argv;
        process.argv = ["node", "codemap", "--version"];
        const processCwd = vi.spyOn(process, "cwd");
        try {
            const options = createOptions(["check"]);
            expect(await runCli(options)).toBe(0);
            expect(options.stdout.text).toBe("");
            expect(processCwd).not.toHaveBeenCalled();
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
        [
            "cwd is missing",
            { cwd: undefined },
            "cwd must be a non-empty string.",
        ],
        ["cwd is empty", { cwd: "" }, "cwd must be a non-empty string."],
    ])("throws a TypeError when %s", async (_label, override, message) => {
        const options = {
            ...createOptions([]),
            ...override,
        } as unknown as RunCliOptionsType;
        await expect(runCli(options)).rejects.toThrow(new TypeError(message));
    });
});
