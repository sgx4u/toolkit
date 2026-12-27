import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { runCli } from "../src/cli/run-cli/run-cli.js";
import { createTemporaryDirectory } from "./temporary-directory.js";

/** What a `codemap` run printed and returned. */
export type CommandResultType = {
    exitCode: number;
    stdout: string;
    stderr: string;
};

/**
 * Runs the `codemap` command line in this process.
 *
 * @param cwd - The folder the command runs in.
 * @param argv - The arguments after `codemap`.
 * @returns The exit code and everything printed.
 */
export async function runCommand(
    cwd: string,
    argv: readonly string[],
): Promise<CommandResultType> {
    const output = { stdout: "", stderr: "" };

    const exitCode = await runCli({
        argv: [...argv],
        stdout: { write: (text: string) => (output.stdout += text) },
        stderr: { write: (text: string) => (output.stderr += text) },
        cwd,
    });

    return { exitCode, ...output };
}

/**
 * Writes text files under a folder, creating the folders they need.
 *
 * @param directory - The absolute folder.
 * @param files - Each file's text by path with `/`, relative to `directory`.
 */
export async function writeFiles(
    directory: string,
    files: Readonly<Record<string, string>>,
): Promise<void> {
    for (const [file, text] of Object.entries(files)) {
        const filePath = path.join(directory, ...file.split("/"));
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, text);
    }
}

/**
 * Reads every file under a folder.
 *
 * @param directory - The absolute folder.
 * @returns Each file's text by path with `/`, relative to `directory`.
 */
export async function readTree(
    directory: string,
): Promise<Record<string, string>> {
    const files: Record<string, string> = {};

    for (const entry of await readdir(directory, {
        recursive: true,
        withFileTypes: true,
    })) {
        if (entry.isFile()) {
            const filePath = path.join(entry.parentPath, entry.name);
            const relative = path
                .relative(directory, filePath)
                .split(path.sep)
                .join("/");
            files[relative] = await readFile(filePath, "utf8");
        }
    }

    return files;
}

/**
 * Creates a temporary project with a tsconfig, a codemap config that maps
 * `src/**\/*.ts`, and the given source files.
 *
 * @param sources - Each file's text by path with `/`.
 * @param config - Config keys that replace the default ones.
 * @returns The project's absolute path.
 */
export async function createCliProject(
    sources: Readonly<Record<string, string>>,
    config: Readonly<Record<string, unknown>> = {},
): Promise<string> {
    const project = await createTemporaryDirectory();

    await writeFiles(project, {
        "tsconfig.json": JSON.stringify({
            compilerOptions: {
                strict: true,
                target: "ES2022",
                lib: ["ES2022"],
                types: [],
            },
            include: ["src"],
        }),
        "docs/graph/codemap.config.json": JSON.stringify({
            schema: 1,
            root: "../..",
            tsconfig: "tsconfig.json",
            packages: [{ id: "pkg:demo", name: "demo", path: "." }],
            include: ["src/**/*.ts"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "view" },
            ...config,
        }),
        ...sources,
    });

    return project;
}

/**
 * Runs git in a test repository, with an identity of its own and without
 * the variables a git hook sets, which would point it at this repository.
 *
 * @param cwd - The repository folder.
 * @param args - The git arguments.
 */
export function runGit(cwd: string, args: readonly string[]): void {
    const environment = Object.fromEntries(
        Object.entries(process.env).filter(
            ([name]) => !name.startsWith("GIT_"),
        ),
    );

    execFileSync(
        "git",
        [
            "-c",
            "user.name=Test",
            "-c",
            "user.email=test@example.com",
            "-c",
            "commit.gpgsign=false",
            "-c",
            "core.hooksPath=.no-hooks",
            "-c",
            "core.autocrlf=false",
            // A commit starts maintenance in the background, whose lock
            // file can vanish while a test reads the whole project.
            "-c",
            "maintenance.auto=false",
            "-c",
            "gc.auto=0",
            ...args,
        ],
        { cwd, env: environment, stdio: "ignore" },
    );
}
