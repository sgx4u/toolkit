import path from "node:path";
import packageJson from "../../../package.json" with { type: "json" };
import { DEFAULT_CONFIG_PATH } from "../../constants/config.constants.js";
import { commandRegistry } from "../command-registry/command-registry.js";
import type { CliCommandType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType, RunCliOptionsType } from "./run-cli.type.js";

type ConfigOptionType =
    | { ok: true; configPath: string | undefined; rest: string[] }
    | { ok: false; error: string };

/**
 * Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.
 *
 * `--config <path>` may appear anywhere and picks the config file, resolved
 * against `cwd`; without it commands use `docs/graph/codemap.config.json`.
 * `--help` and `--version` print and resolve to `0`; `--help` or `-h` after a
 * command name prints the same usage and runs nothing. Whatever a command throws
 * is printed to `stderr` as `codemap: <message>` and resolves to `2`, so the
 * promise does not reject. The function never calls `process.exit`, and its
 * arguments, folder, streams and environment come only from `options`.
 *
 * @returns The exit code: `0` success, `1` problems found, `2` called wrongly, a bad config, or a file that could not be read or written.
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
    const { argv, stdout, stderr, cwd, env = {} } = options;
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

    if (
        commandArguments.includes("--help") ||
        commandArguments.includes("-h")
    ) {
        stdout.write(formatUsage(commandRegistry));
        return 0;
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
            env,
            configPath,
            isConfigPathGiven: configOption.configPath !== undefined,
        });
    } catch (error) {
        stderr.write(
            `codemap: ${error instanceof Error ? error.message : String(error)}\n`,
        );
        return 2;
    }
}

/** Takes `--config` out of the arguments, or says what is wrong with it. */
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

/** The text `--help` prints. */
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

/** One line per command, with the descriptions in one column. */
function formatCommandLines(commands: readonly CliCommandType[]): string[] {
    const width = Math.max(...commands.map((command) => command.name.length));

    return commands.map(
        (command) => `  ${command.name.padEnd(width)}  ${command.description}`,
    );
}
