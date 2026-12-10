import path from "node:path";
import packageJson from "../../../package.json" with { type: "json" };
import { DEFAULT_CONFIG_PATH } from "../../constants/config.constants.js";
import { CodemapConfigError } from "../../config/codemap-config-error/codemap-config-error.js";
import { CodemapNotesError } from "../../notes/codemap-notes-error/codemap-notes-error.js";
import { commandRegistry } from "../command-registry/command-registry.js";
import type { CliCommandType } from "../command-registry/command-registry.js";
import type { ExitCodeType, RunCliOptionsType } from "./run-cli.type.js";

type ConfigOptionType =
    | { ok: true; configPath: string | undefined; rest: string[] }
    | { ok: false; error: string };

/**
 * Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.
 *
 * `--config <path>` (or `--config=<path>`) may appear anywhere and picks the
 * config file, resolved against `cwd`; without it commands use
 * `docs/graph/codemap.config.json`. The first remaining argument picks a
 * registered command, which receives the rest. `--help`, `-h` and no
 * argument print usage to `stdout` and resolve to `0`. `--version` and `-v`
 * print the package version and resolve to `0`. An unknown command, or
 * `--config` without a path or given twice, prints an error and usage to
 * `stderr` and resolves to `2`. A command that throws `CodemapConfigError`
 * or `CodemapNotesError` has its message printed to `stderr`, and `runCli`
 * resolves to `2`. The
 * function never calls `process.exit` and never reads `process`.
 *
 * @param options - The arguments after the program name, where to write, and the working folder.
 * @returns The exit code: `0` success, `1` problems found, `2` called wrongly or a bad config.
 * @throws {TypeError} When `argv` is not an array of strings, `stdout` or `stderr` has no `write` method, or `cwd` is not a string.
 * @example
 * const code = await runCli({
 *     argv: process.argv.slice(2),
 *     stdout: process.stdout,
 *     stderr: process.stderr,
 *     cwd: process.cwd(),
 * });
 * process.exitCode = code;
 */
export async function runCli(
    options: RunCliOptionsType,
): Promise<ExitCodeType> {
    assertRunCliOptions(options);
    const { argv, stdout, stderr, cwd } = options;
    const configOption = extractConfigOption(argv);
    if (!configOption.ok) {
        stderr.write(
            `codemap: ${configOption.error}\n\n${formatUsage(commandRegistry)}`,
        );
        return 2;
    }
    const [commandName, ...commandArguments] = configOption.rest;

    if (
        commandName === undefined ||
        commandName === "--help" ||
        commandName === "-h"
    ) {
        stdout.write(formatUsage(commandRegistry));
        return 0;
    }
    if (commandName === "--version" || commandName === "-v") {
        stdout.write(`${packageJson.version}\n`);
        return 0;
    }

    const command = commandRegistry.find(
        (candidate) => candidate.name === commandName,
    );
    if (command === undefined) {
        stderr.write(
            `codemap: unknown command "${commandName}".\n\n${formatUsage(commandRegistry)}`,
        );
        return 2;
    }

    const configPath = path.resolve(
        cwd,
        configOption.configPath ?? DEFAULT_CONFIG_PATH,
    );
    try {
        return await command.run({
            argv: commandArguments,
            stdout,
            stderr,
            cwd,
            configPath,
        });
    } catch (error) {
        if (
            error instanceof CodemapConfigError ||
            error instanceof CodemapNotesError
        ) {
            stderr.write(`codemap: ${error.message}\n`);
            return 2;
        }
        throw error;
    }
}

function assertRunCliOptions(options: RunCliOptionsType): void {
    const { argv, stdout, stderr, cwd } = options;
    if (
        !Array.isArray(argv) ||
        !argv.every((argument) => typeof argument === "string")
    ) {
        throw new TypeError("argv must be an array of strings.");
    }
    if (typeof stdout?.write !== "function") {
        throw new TypeError("stdout must have a write method.");
    }
    if (typeof stderr?.write !== "function") {
        throw new TypeError("stderr must have a write method.");
    }
    if (typeof cwd !== "string" || cwd === "") {
        throw new TypeError("cwd must be a non-empty string.");
    }
}

function extractConfigOption(argv: readonly string[]): ConfigOptionType {
    const rest: string[] = [];
    let configPath: string | undefined;
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index] as string;
        let value: string | undefined;
        if (argument === "--config") {
            value = argv[index + 1];
            index += 1;
        } else if (argument.startsWith("--config=")) {
            value = argument.slice("--config=".length);
        } else {
            rest.push(argument);
            continue;
        }
        if (value === undefined || value === "" || value.startsWith("-")) {
            return { ok: false, error: "--config needs a file path." };
        }
        if (configPath !== undefined) {
            return { ok: false, error: "--config is given more than once." };
        }
        configPath = value;
    }
    return { ok: true, configPath, rest };
}

function formatUsage(commands: readonly CliCommandType[]): string {
    const lines = [
        "Usage: codemap [--config <path>] <command> [arguments]",
        "",
        "Commands:",
        ...formatCommandLines(commands),
        "",
        "Options:",
        `  --config <path>  Config file (default: ${DEFAULT_CONFIG_PATH})`,
        "  -h, --help       Print this help",
        "  -v, --version    Print the version",
        "",
    ];
    return lines.join("\n");
}

function formatCommandLines(commands: readonly CliCommandType[]): string[] {
    if (commands.length === 0) {
        return ["  (none yet)"];
    }
    const width = Math.max(...commands.map((command) => command.name.length));
    return commands.map(
        (command) => `  ${command.name.padEnd(width)}  ${command.description}`,
    );
}
