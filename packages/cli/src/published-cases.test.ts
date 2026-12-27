import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runCommand } from "./index.js";

/**
 * Argument cases of two public test suites, ported as data.
 *
 * `cross-spawn` (test/index.test.js),
 * https://github.com/moxystudio/node-cross-spawn, MIT:
 * Copyright (c) 2018-2026 Made With MOXY Lda <hello@moxy.studio>
 *
 * Rust (tests/ui/std/windows-bat-args.rs), https://github.com/rust-lang/rust,
 * MIT or Apache-2.0: Copyright (c) The Rust Project Contributors
 *
 * The MIT License of both:
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to
 * deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
 * sell copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 * DEALINGS IN THE SOFTWARE.
 */

const isWindows = process.platform === "win32";

const crossSpawnArguments = [
    ["foo", "", "bar", "André Cruz"],
    // Special characters of shells.
    [
        ...["()", "[]", "%!", "^<", ">&", "|;", ", ", "!=", "\\*", '"f"'],
        ...["?.", "=`", "'", '\\"', "bar\\", '"foo|bar>baz"'],
        '"(foo|bar>baz|foz)"',
    ],
    // Sequences of backslashes.
    [
        ...["a\\b", 'a\\"b', 'a\\\\"b', 'x\\\\" --evil', "C:\\dir\\"],
        ...["C:\\dir\\\\", "\\\\server\\share\\"],
    ],
    [
        ...["hello", "foo bar", "%PATH%", "x^y", "", '" & echo injected & "'],
        ...['\\" & echo injected & \\"', 'a"b & echo injected'],
        ...['"|echo injected', "a&b", "!PATH!", '"quoted"'],
        ...["%CROSS_SPAWN_TEST%", '"%CROSS_SPAWN_TEST%"'],
    ],
];

const rustArguments = [
    ["a", "b"],
    ["c is for cat", "d is for dog"],
    ['"', ' "'],
    ["\\", "\\"],
    [">file.txt"],
    ["whoami.exe"],
    ["&a.exe"],
    ["&echo hello "],
    ["&echo hello", "&whoami", ">file.txt"],
    ["!TMP!"],
    ["key=value"],
    ['"key=value"'],
    ["key = value"],
    ['key=["value"]'],
    ["", "a=b"],
    ['key="foo bar"'],
    ['key=["my_value]'],
    ['key=["my_value","other-value"]'],
    ["key\\=value"],
    ['key="&whoami"'],
    ['key="value"=5'],
    ['key=[">file.txt"]'],
    ["%hello"],
    ["%PATH%"],
    ["%%cd:~,%"],
    ["%PATH%PATH%"],
    ['">file.txt'],
    ['abc"&echo hello'],
    ['123">file.txt'],
    ['"&echo hello&whoami.exe'],
    ['hello^"world', "hello &echo oh no >file.txt"],
];

const cases = [...crossSpawnArguments, ...rustArguments];

/** Writes its arguments as JSON. */
const echoScript =
    "process.stdout.write(JSON.stringify(process.argv.slice(2)))";

let folder = "";
beforeAll(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "published cases "));
    await writeFile(path.join(folder, "echo.js"), echoScript);
});
afterAll(async () => {
    await rm(folder, { recursive: true, force: true, maxRetries: 10 });
});

/** Runs a file in the temporary folder and reads the arguments it got. */
async function echo(
    command: string,
    commandArguments: readonly string[],
): Promise<unknown> {
    const result = await runCommand({
        command,
        arguments: commandArguments,
        directory: folder,
        environment: { CROSS_SPAWN_TEST: "expanded" },
    });
    expect(result).toMatchObject({ success: true, stderr: "" });
    return JSON.parse(result.stdout as string);
}

describe("published argument cases with a program", () => {
    it.each(cases.map((values) => [values]))(
        "passes %j unchanged",
        async (values) => {
            await expect(
                echo(process.execPath, ["echo.js", ...values]),
            ).resolves.toEqual(values);
        },
    );
});

describe.runIf(isWindows)("published argument cases with a batch file", () => {
    const node = `"${process.execPath}" "%~dp0echo.js"`;
    const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const shims: Record<string, string[]> = {
        forward: [`@${node} %*`],
        // The form `npm` writes for a command of a package.
        npm: [
            "@ECHO off",
            "GOTO start",
            ":find_dp0",
            "SET dp0=%~dp0",
            "EXIT /b",
            ":start",
            "SETLOCAL",
            "CALL :find_dp0",
            `SET "_prog=${process.execPath}"`,
            'endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\echo.js" %*',
        ],
        // The form `pnpm` writes.
        pnpm: [
            "@SETLOCAL",
            '@IF EXIST "%~dp0\\node.exe" (',
            `  "%~dp0\\node.exe"  "%~dp0\\echo.js" %*`,
            ") ELSE (",
            "  @SET PATHEXT=%PATHEXT:;.JS;=;%",
            `  ${node} %*`,
            ")",
        ],
    };

    beforeAll(async () => {
        for (const [name, lines] of Object.entries(shims)) {
            await writeFile(
                path.join(folder, `${name}.cmd`),
                lines.join("\r\n"),
            );
        }
        await writeFile(
            path.join(folder, "numbered.bat"),
            `@${node} ${numbers.map((n) => `%${n}`).join(" ")}`,
        );
        await writeFile(
            path.join(folder, "stripped.bat"),
            `@${node} ${numbers.map((n) => `"%~${n}"`).join(" ")}`,
        );
        await writeFile(path.join(folder, "exits.cmd"), "@exit /b 3\r\n");
        await writeFile(path.join(folder, "loud.cmd"), "echo only this\r\n");
    });

    it.each(["forward.cmd", "npm.cmd", "pnpm.cmd"])(
        "passes every case through %s unchanged",
        async (shim) => {
            for (const values of cases) {
                await expect(
                    echo(path.join(folder, shim), values),
                ).resolves.toEqual(values);
            }
        },
        60_000,
    );

    it("passes every case through %1 to %9 unchanged", async () => {
        for (const values of cases) {
            for (let start = 0; start < values.length; start += 9) {
                const part = values.slice(start, start + 9);
                await expect(
                    echo(path.join(folder, "numbered.bat"), part),
                ).resolves.toEqual(part);
            }
        }
    }, 60_000);

    // The file names all nine, so the ones that are not given arrive empty.
    it('passes every case through "%~1" unchanged', async () => {
        for (const values of cases) {
            for (const value of values) {
                const got = (await echo(path.join(folder, "stripped.bat"), [
                    value,
                ])) as string[];
                expect(got[0]).toBe(value);
                expect(got.slice(1).filter((item) => item !== "")).toEqual([]);
            }
        }
    }, 120_000);

    it("finds a batch file on PATH by its name", async () => {
        const result = await runCommand({
            command: "forward",
            arguments: ["a b"],
            environment: { PATH: folder },
        });

        expect(result.stdout).toBe('["a b"]');
    });

    it("gives the exit code of a batch file and no echo of it", async () => {
        await expect(
            runCommand({ command: path.join(folder, "exits.cmd") }),
        ).resolves.toMatchObject({ reason: "exitCode", exitCode: 3 });
        await expect(
            runCommand({ command: path.join(folder, "loud.cmd") }),
        ).resolves.toMatchObject({ stdout: "only this\r\n" });
    });

    it.each(["a\nb", "a\rb"])("refuses the line break in %j", async (value) => {
        await expect(
            runCommand({
                command: path.join(folder, "forward.cmd"),
                arguments: [value],
            }),
        ).resolves.toMatchObject({ reason: "invalidArgument" });
    });

    it.each(["a^b", "100%"])(
        "refuses a batch file in the folder %s",
        async (name) => {
            const inner = path.join(folder, name);
            await mkdir(inner, { recursive: true });
            await writeFile(path.join(inner, "tool.cmd"), "@exit /b 0\r\n");

            await expect(
                runCommand({ command: path.join(inner, "tool.cmd") }),
            ).resolves.toMatchObject({ reason: "invalidArgument" });
        },
    );

    it("does not run a name that ends in a dot or a space", async () => {
        for (const ending of [".", " ", " .. "]) {
            await expect(
                runCommand({
                    command: path.join(folder, `forward.cmd${ending}`),
                }),
            ).resolves.toMatchObject({ reason: "commandNotFound" });
        }
    });

    it("says that a line over 8191 characters is too long", async () => {
        const command = path.join(folder, "forward.cmd");

        await expect(echo(command, ["x".repeat(7500)])).resolves.toHaveLength(
            1,
        );
        await expect(
            runCommand({ command, arguments: ["x".repeat(8191)] }),
        ).resolves.toMatchObject({ reason: "argumentsTooLong" });
    });
});
