import packageJson from "../../../package.json" with { type: "json" };
import { commandRegistry } from "../command-registry/command-registry.js";
import type { CliCommandType } from "../command-registry/command-registry.js";
import type { ExitCodeType, RunCliOptionsType } from "./run-cli.type.js";

/**
 * Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.
 *
 * The first argument picks a registered command, which receives the
 * remaining arguments. `--help`, `-h` and no argument print usage to
 * `stdout` and resolve to `0`. `--version` and `-v` print the package
 * version and resolve to `0`. Any other first argument prints an error and
 * usage to `stderr` and resolves to `2`. The function never calls
 * `process.exit` and never reads `process`, so the caller decides what to
 * do with the code.
 *
 * @param options - The arguments after the program name, and where to write.
 * @returns The exit code: `0` success, `1` problems found, `2` called wrongly.
 * @throws {TypeError} When `argv` is not an array of strings, or `stdout` or `stderr` has no `write` method.
 * @example
 * const code = await runCli({
 *     argv: process.argv.slice(2),
 *     stdout: process.stdout,
 *     stderr: process.stderr,
 * });
 * process.exitCode = code;
 */
export async function runCli(
    options: RunCliOptionsType,
): Promise<ExitCodeType> {
    assertRunCliOptions(options);
    const { argv, stdout, stderr } = options;
    const [commandName, ...commandArguments] = argv;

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

    return command.run({ argv: commandArguments, stdout, stderr });
}

function assertRunCliOptions(options: RunCliOptionsType): void {
    const { argv, stdout, stderr } = options;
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
}

function formatUsage(commands: readonly CliCommandType[]): string {
    const lines = [
        "Usage: codemap <command> [arguments]",
        "",
        "Commands:",
        ...formatCommandLines(commands),
        "",
        "Options:",
        "  -h, --help     Print this help",
        "  -v, --version  Print the version",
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
