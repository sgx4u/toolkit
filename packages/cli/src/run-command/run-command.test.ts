import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import {
    chmod,
    copyFile,
    mkdir,
    mkdtemp,
    rm,
    writeFile,
} from "node:fs/promises";
import { tmpdir, userInfo } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { runCommand } from "../index.js";
import { findCommand } from "../find-command/find-command.js";
import { streamCommandLines } from "../stream-command-lines/stream-command-lines.js";
import { toSystemPath } from "../utils/environment.util.js";

const node = process.execPath;
const isWindows = process.platform === "win32";

let folder = "";
beforeAll(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "run command "));
    await writeFile(path.join(folder, "tool.cmd"), "@echo planted\r\n");
    await writeFile(path.join(folder, "not-executable"), "x");
});
afterAll(async () => {
    await rm(folder, { recursive: true, force: true, maxRetries: 10 });
});

/** Runs a Node script given as text. */
function runScript(script: string, ...scriptArguments: string[]) {
    return runCommand({
        command: node,
        arguments: ["-e", script, ...scriptArguments],
    });
}

/** Whether a process with the id still runs. */
function isAlive(processId: number): boolean {
    try {
        process.kill(processId, 0);
        return true;
    } catch {
        return false;
    }
}

/** A script that starts a child of its own and prints both ids. */
const startsGrandchild = `
const child = require("child_process").spawn(process.execPath,
    ["-e", "setInterval(() => {}, 1000)"], { stdio: "inherit" });
console.log(process.pid + " " + child.pid);
setInterval(() => {}, 1000);
`;

/** Waits for the ids of a `startsGrandchild` result to be gone. */
async function expectGone(output: string): Promise<void> {
    const ids = output.trim().split(" ").map(Number);
    expect(ids).toHaveLength(2);
    for (let tries = 0; tries < 100 && ids.some(isAlive); tries += 1) {
        await delay(20);
    }
    expect(ids.filter(isAlive)).toEqual([]);
}

describe("runCommand", () => {
    it("gives the output and exit code of a program", async () => {
        await expect(
            runCommand({ command: node, arguments: ["-p", "1 + 1"] }),
        ).resolves.toStrictEqual({
            success: true,
            exitCode: 0,
            stdout: "2\n",
            stderr: "",
            isTruncated: false,
            isOutputComplete: true,
        });
    });

    it("gives both streams and a failing exit code", async () => {
        const result = await runScript(
            "process.stdout.write('out'); process.stderr.write('err'); process.exitCode = 3",
        );

        expect(result).toMatchObject({
            success: false,
            reason: "exitCode",
            exitCode: 3,
            signal: undefined,
            message: `Command exited with code 3: ${node}`,
            stdout: "out",
            stderr: "err",
        });
    });

    it("gives a missing command as a result", async () => {
        await expect(
            runCommand({ command: "no-such-tool", arguments: ["secret"] }),
        ).resolves.toStrictEqual({
            success: false,
            reason: "commandNotFound",
            message: "Command not found: no-such-tool",
            exitCode: undefined,
            signal: undefined,
            stdout: "",
            stderr: "",
            isTruncated: false,
            isOutputComplete: true,
        });
    });

    it("says that a directory is missing", async () => {
        for (const directory of [
            path.join(folder, "missing"),
            path.join(folder, "tool.cmd"),
        ]) {
            await expect(
                runCommand({ command: node, directory }),
            ).resolves.toMatchObject({ reason: "directoryNotFound" });
        }
    });

    it("refuses a NUL character", async () => {
        for (const options of [
            { command: "a\0" },
            { command: node, arguments: ["a\0b"] },
            { command: node, environment: { NAME: "a\0b" } },
            { command: node, directory: "a\0b" },
        ]) {
            await expect(runCommand(options)).resolves.toMatchObject({
                reason: "invalidArgument",
            });
        }
    });

    it("throws for an environment name that holds =", async () => {
        const options = { command: node, environment: { "A=secret": "x" } };

        await expect(runCommand(options)).rejects.toThrow(
            new RangeError(
                'runCommand: environment must be names without "=", received A=...',
            ),
        );
        await expect(streamCommandLines(options).next()).rejects.toThrow(
            /^streamCommandLines: environment/,
        );
        await expect(findCommand(options)).rejects.toThrow(
            /^findCommand: environment/,
        );
    });

    it("says that a missing command is missing, also when aborted", async () => {
        await expect(
            runCommand({
                command: "no-such-tool",
                signal: AbortSignal.abort(),
            }),
        ).resolves.toMatchObject({ reason: "commandNotFound" });
    });

    it("says that arguments are too long", async () => {
        await expect(
            runScript("", "x".repeat(3_000_000)),
        ).resolves.toMatchObject({ reason: "argumentsTooLong" });
    });

    it("gives the arguments as written", async () => {
        const values = ["a b", "", '"', "\\", "$HOME", "*", "a&b", "a\nb", "é"];
        const result = await runScript(
            "console.log(JSON.stringify(process.argv.slice(1)))",
            ...values,
        );

        expect(JSON.parse(result.stdout)).toEqual(values);
    });

    it("starts in the directory", async () => {
        const result = await runCommand({
            command: node,
            arguments: ["-p", "process.cwd()"],
            directory: folder,
        });

        expect(path.basename(result.stdout.trim())).toBe(path.basename(folder));
    });

    it("changes and removes environment names", async () => {
        vi.stubEnv("PROCESS_TEST_REMOVED", "here");
        const result = await runCommand({
            command: node,
            arguments: [
                "-p",
                "[process.env.PROCESS_TEST_ADDED, process.env.PROCESS_TEST_REMOVED].join()",
            ],
            environment: {
                PROCESS_TEST_ADDED: "added",
                PROCESS_TEST_REMOVED: undefined,
            },
        });
        vi.unstubAllEnvs();

        expect(result.stdout).toBe("added,\n");
    });

    it("can leave out the environment of this process", async () => {
        vi.stubEnv("PROCESS_TEST_INHERITED", "here");
        const result = await runCommand({
            command: node,
            arguments: ["-p", "process.env.PROCESS_TEST_INHERITED"],
            inheritsEnvironment: false,
        });
        vi.unstubAllEnvs();

        expect(result.stdout).toBe("undefined\n");
    });

    it.runIf(isWindows)("replaces a name in any spelling", async () => {
        vi.stubEnv("Process_Test_Case", "old");
        const result = await runCommand({
            command: node,
            arguments: [
                "-p",
                "Object.keys(process.env).filter((k) => k.toUpperCase() === 'PROCESS_TEST_CASE').map((k) => k + '=' + process.env[k]).join()",
            ],
            environment: { PROCESS_TEST_CASE: "new" },
        });
        vi.unstubAllEnvs();

        expect(result.stdout).toBe("PROCESS_TEST_CASE=new\n");
    });

    it.runIf(isWindows)(
        "keeps the system's own variables until they are blanked",
        async () => {
            vi.stubEnv("USERNAME", "ada");
            const read = async (value: string | undefined) => {
                const result = await runCommand({
                    command: node,
                    arguments: [
                        "-p",
                        "[process.env.PATH, process.env.USERNAME].map(Boolean).join()",
                    ],
                    environment: { PATH: value, USERNAME: value },
                });
                return result.stdout;
            };

            await expect(read(undefined)).resolves.toBe("true,true\n");
            await expect(read("")).resolves.toBe("false,false\n");
            vi.unstubAllEnvs();
        },
    );

    it.runIf(isWindows)(
        "leaves delayed expansion of a batch file to the file",
        async () => {
            const file = path.join(folder, "delayed.cmd");
            await writeFile(
                file,
                `@setlocal enabledelayedexpansion\r\n@"${node}" -p "JSON.stringify(process.argv.slice(1))" %*\r\n`,
            );

            const result = await runCommand({
                command: file,
                arguments: ["a!PROCESS_TEST_MARK!b", "hi!"],
                environment: { PROCESS_TEST_MARK: "-" },
            });

            expect(JSON.parse(result.stdout)).toEqual(["a-b", "hi"]);
        },
    );

    it("writes the input to the program", async () => {
        for (const input of ["héllo", new TextEncoder().encode("héllo")]) {
            await expect(
                runCommand({
                    command: node,
                    arguments: ["-e", "process.stdin.pipe(process.stdout)"],
                    input,
                }),
            ).resolves.toMatchObject({ stdout: "héllo" });
        }
    });

    it("gives an empty standard input without input", async () => {
        await expect(
            runScript(
                "process.stdin.on('end', () => console.log('end')).resume()",
            ),
        ).resolves.toMatchObject({ stdout: "end\n" });
    });

    it("accepts input the program does not read", async () => {
        await expect(
            runCommand({
                command: node,
                arguments: ["-e", ""],
                input: "x".repeat(10_000_000),
            }),
        ).resolves.toMatchObject({ success: true });
    });

    it("gives bytes of standard output", async () => {
        const result = await runCommand({
            command: node,
            arguments: [
                "-e",
                "process.stdout.write(Buffer.from([0, 255, 1])); process.stderr.write('e')",
            ],
            output: "bytes",
        });

        expect(result.stdout).toStrictEqual(new Uint8Array([0, 255, 1]));
        expect(result.stderr).toBe("e");
    });

    it("keeps only the start of long bytes", async () => {
        const result = await runCommand({
            command: node,
            arguments: ["-e", "process.stdout.write('abcdefgh')"],
            output: "bytes",
            maximumOutputSize: 3,
        });

        expect(result.stdout).toStrictEqual(new TextEncoder().encode("abc"));
        expect(result.isTruncated).toBe(true);
    });

    it("gives no text with inherited output", async () => {
        await expect(
            runCommand({
                command: node,
                arguments: ["-e", ""],
                output: "inherit",
            }),
        ).resolves.toMatchObject({ success: true, stdout: "", stderr: "" });
    });

    it("keeps the start and end of long text", async () => {
        const result = await runCommand({
            command: node,
            arguments: ["-e", "process.stdout.write('abcdefghij')"],
            maximumOutputSize: 5,
        });

        expect(result.stdout).toBe("abc\n[... 5 bytes left out ...]\nij");
        expect(result.isTruncated).toBe(true);
    });

    it("keeps text of exactly the limit whole", async () => {
        const result = await runCommand({
            command: node,
            arguments: ["-e", "process.stderr.write('abcde')"],
            maximumOutputSize: 5,
        });

        expect(result).toMatchObject({ stderr: "abcde", isTruncated: false });
    });

    it("cuts long text between characters", async () => {
        const result = await runCommand({
            command: node,
            arguments: ["-e", "process.stdout.write('€'.repeat(10))"],
            maximumOutputSize: 8,
        });

        expect(result.stdout).toBe("€\n[... 24 bytes left out ...]\n€");
    });

    it("stays bounded for a lot of output", async () => {
        const result = await runScript(
            "const b = Buffer.alloc(1e6, 'x'); for (let i = 0; i < 50; i++) process.stdout.write(b); process.stdout.write('end')",
        );

        expect(result.stdout.length).toBeLessThan(10_500_000);
        expect(result.stdout.endsWith("xend")).toBe(true);
        expect(result.stdout).toContain(
            `[... ${50_000_003 - 10_485_760} bytes left out ...]`,
        );
    });

    it("stops the whole tree at the time limit", async () => {
        const result = await runCommand({
            command: node,
            arguments: ["-e", startsGrandchild],
            timeout: 1500,
        });

        expect(result).toMatchObject({
            success: false,
            reason: "timeout",
            message: `Command timed out after 1500 ms: ${node}`,
            isOutputComplete: true,
        });
        await expectGone(result.stdout);
    });

    it("stops the whole tree on an abort", async () => {
        const controller = new AbortController();
        setTimeout(() => controller.abort(), 1500);
        const result = await runCommand({
            command: node,
            arguments: ["-e", startsGrandchild],
            signal: controller.signal,
        });

        expect(result).toMatchObject({ success: false, reason: "aborted" });
        await expectGone(result.stdout);
    });

    it("starts nothing for a signal that has aborted", async () => {
        await expect(
            runCommand({ command: node, signal: AbortSignal.abort() }),
        ).resolves.toMatchObject({
            reason: "aborted",
            exitCode: undefined,
        });
    });

    it.skipIf(isWindows)(
        "forces a program that ignores SIGTERM after the grace period",
        async () => {
            const result = await runCommand({
                command: node,
                arguments: [
                    "-e",
                    "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)",
                ],
                timeout: 500,
                killGracePeriod: 300,
            });

            expect(result).toMatchObject({
                reason: "timeout",
                signal: "SIGKILL",
                exitCode: undefined,
            });
        },
    );

    it.skipIf(isWindows)(
        "keeps the first reason when the program then exits with 0",
        async () => {
            const result = await runCommand({
                command: node,
                arguments: [
                    "-e",
                    "process.on('SIGTERM', () => process.exit(0)); setInterval(() => {}, 1000)",
                ],
                timeout: 500,
            });

            expect(result).toMatchObject({ reason: "timeout", exitCode: 0 });
        },
    );

    it.skipIf(isWindows)("gives the signal that ended a program", async () => {
        const result = await runScript("process.kill(process.pid, 'SIGKILL')");

        expect(result).toMatchObject({
            reason: "signal",
            signal: "SIGKILL",
            message: `Command was ended by SIGKILL: ${node}`,
        });
    });

    it.skipIf(isWindows)("says that a file cannot be executed", async () => {
        await chmod(path.join(folder, "not-executable"), 0o644);

        await expect(
            runCommand({ command: path.join(folder, "not-executable") }),
        ).resolves.toMatchObject({ reason: "notExecutable" });
    });

    it("does not wait for a process that keeps a pipe open", async () => {
        const started = performance.now();
        const result = await runScript(`
            require("child_process").spawn(process.execPath,
                ["-e", "setTimeout(() => {}, 4000)"],
                { detached: true, stdio: ["ignore", "inherit", "inherit"] }).unref();
            console.log("x");
        `);

        expect(result).toMatchObject({
            success: true,
            stdout: "x\n",
            isOutputComplete: false,
        });
        expect(performance.now() - started).toBeLessThan(3500);
    });

    it("does not run a command of the current folder", async () => {
        await expect(
            runCommand({ command: "tool", directory: folder }),
        ).resolves.toMatchObject({ reason: "commandNotFound" });
    });

    it.each([
        ["timeout", 0],
        ["timeout", Number.NaN],
        ["timeout", 2 ** 31],
        ["killGracePeriod", -1],
        ["maximumOutputSize", 0],
        ["maximumOutputSize", 1.5],
        ["maximumOutputSize", 268_435_457],
    ])("rejects %s %d", async (name, value) => {
        await expect(
            runCommand({ command: node, [name]: value }),
        ).rejects.toThrow(
            new RegExp(`^runCommand: ${name} must be .*, received ${value}$`),
        );
    });
});

/** Makes a folder below the test folder whose path has `length` characters. */
async function makeFolder(length: number): Promise<string> {
    let made = folder;
    while (length - made.length > 101) made = path.join(made, "a".repeat(100));
    made = path.join(made, "b".repeat(length - made.length - 1));
    await mkdir(made, { recursive: true });
    return made;
}

describe.runIf(isWindows)("a start that Windows refuses", () => {
    const program = toSystemPath("whoami.exe");

    it("starts in a directory of 258 characters, not of 259", async () => {
        const longest = await makeFolder(258);
        const longer = await makeFolder(259);

        await expect(
            runCommand({ command: program, directory: longest }),
        ).resolves.toMatchObject({ success: true });
        await expect(
            runCommand({ command: program, directory: longer }),
        ).resolves.toMatchObject({
            reason: "invalidArgument",
            message: `The directory or program path is too long for Windows: ${program}`,
        });
    });

    it("starts a program path of 259 characters, not of 260", async () => {
        const holder = await makeFolder(240);
        const longest = path.join(holder, `${"w".repeat(14)}.exe`);
        const longer = path.join(holder, `${"w".repeat(15)}.exe`);
        await copyFile(program, longest);
        await copyFile(program, longer);

        expect(longest).toHaveLength(259);
        await expect(runCommand({ command: longest })).resolves.toMatchObject({
            success: true,
        });
        await expect(runCommand({ command: longer })).resolves.toMatchObject({
            reason: "invalidArgument",
        });
    });

    it("gives a batch file in a long directory the same reason", async () => {
        const batch = path.join(folder, "empty.cmd");
        await writeFile(batch, "@exit /b 0\r\n");

        await expect(
            runCommand({ command: batch, directory: await makeFolder(300) }),
        ).resolves.toMatchObject({ reason: "invalidArgument" });
    });

    it.each([
        ["text.exe", "hello"],
        ["empty.exe", ""],
        ["header.exe", `MZ${"\0".repeat(200)}`],
        ["text.com", "hello"],
    ])("says that %s is no program", async (name, content) => {
        const file = path.join(folder, name);
        await writeFile(file, content);

        await expect(runCommand({ command: file })).resolves.toMatchObject({
            reason: "notExecutable",
        });
    });

    it("says that a path below a locked folder may not be run", async () => {
        const locked = path.join(folder, "locked");
        await mkdir(locked);
        await copyFile(program, path.join(locked, "tool.exe"));
        const user = userInfo().username;
        execFileSync("icacls", [locked, "/deny", `${user}:(OI)(CI)(RX)`]);
        try {
            await expect(
                runCommand({ command: path.join(locked, "tool.exe") }),
            ).resolves.toMatchObject({ reason: "notExecutable" });
        } finally {
            execFileSync("icacls", [locked, "/remove:d", user]);
        }
    });
});

describe.skipIf(isWindows)("a start that Linux or macOS refuses", () => {
    it.skipIf(process.getuid?.() === 0)(
        "says which part may not be entered",
        async () => {
            const locked = path.join(folder, "locked");
            await mkdir(path.join(locked, "inner"), { recursive: true });
            await chmod(locked, 0o600);
            try {
                for (const directory of [locked, path.join(locked, "inner")]) {
                    await expect(
                        runCommand({ command: node, directory }),
                    ).resolves.toMatchObject({
                        reason: "invalidArgument",
                        message: `No permission to enter the directory: ${directory}`,
                    });
                }
                await expect(
                    runCommand({ command: path.join(locked, "tool") }),
                ).resolves.toMatchObject({ reason: "notExecutable" });
                await expect(
                    runCommand({
                        command: "no-such-tool",
                        environment: { PATH: locked },
                    }),
                ).resolves.toMatchObject({ reason: "commandNotFound" });
            } finally {
                await chmod(locked, 0o755);
            }
        },
    );

    it("says that a directory path is too long", async () => {
        await expect(
            runCommand({
                command: node,
                directory: path.join(folder, "n".repeat(300)),
            }),
        ).resolves.toMatchObject({ reason: "invalidArgument" });
    });
});

describe("runCommand when this program exits", () => {
    /** Lets a child Node run the source, where `.js` names a `.ts` file. */
    const loader = `data:text/javascript,${encodeURIComponent(
        `import { registerHooks } from "node:module";
        registerHooks({ resolve(specifier, context, next) {
            const isSource = context.parentURL?.endsWith(".ts") === true && /^\\..*\\.js$/.test(specifier);
            return next(isSource ? specifier.slice(0, -3) + ".ts" : specifier, context);
        } });`,
    )}`;
    const source = new URL("./run-command.ts", import.meta.url).href;

    /**
     * Starts a command from a program of its own, which exits while the
     * command runs, and says whether the command still finished its work.
     */
    async function finishesAfterExit(
        name: string,
        command: string,
    ): Promise<boolean> {
        const started = path.join(folder, `${name}.started`);
        const done = path.join(folder, `${name}.done`);
        const late = path.join(folder, "late.js");
        await writeFile(
            late,
            `const { writeFileSync } = require("node:fs");
            writeFileSync(process.argv[2], "");
            setTimeout(() => writeFileSync(process.argv[3], ""), 1000);`,
        );
        const commandArguments =
            command === node ? [late, started, done] : [started, done];
        execFileSync(node, [
            "--import",
            loader,
            "--input-type=module",
            "-e",
            `import { existsSync } from "node:fs";
            import { runCommand } from ${JSON.stringify(source)};
            void runCommand(${JSON.stringify({ command, arguments: commandArguments })});
            setInterval(() => {
                if (existsSync(${JSON.stringify(started)})) process.exit(0);
            }, 20);`,
        ]);
        // Longer than the command needs, which also lets it end.
        await delay(3000);
        return existsSync(done);
    }

    it("ends a command on Windows, and leaves it running elsewhere", async () => {
        await expect(finishesAfterExit("direct", node)).resolves.toBe(
            !isWindows,
        );
    }, 30_000);

    it.runIf(isWindows)(
        "leaves what a batch file started running",
        async () => {
            const batch = path.join(folder, "late.cmd");
            await writeFile(batch, `@"${node}" "%~dp0late.js" %1 %2\r\n`);

            await expect(finishesAfterExit("batch", batch)).resolves.toBe(true);
        },
        30_000,
    );
});
