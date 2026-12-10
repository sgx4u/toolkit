import type { CliOutputType, ExitCodeType } from "../run-cli/run-cli.type.js";

/** What a command receives when `codemap <name>` runs it. */
export type CliCommandContextType = {
    /** The arguments after the command name. */
    argv: readonly string[];

    /** Receives the command's normal output. */
    stdout: CliOutputType;

    /** Receives the command's problem reports. */
    stderr: CliOutputType;

    /** The folder the command runs in. */
    cwd: string;

    /**
     * The config file, absolute: `--config <path>` resolved against `cwd`,
     * or `docs/graph/codemap.config.json` there. A command that needs the
     * config passes it to `loadConfig`; a `CodemapConfigError` it throws
     * makes `runCli` print the message and resolve to `2`.
     */
    configPath: string;
};

/** One `codemap` subcommand: its name, a one-line description and its run function. */
export type CliCommandType = {
    /** The word after `codemap`, such as `update`. */
    name: string;

    /** One line for `codemap --help`. */
    description: string;

    /** Runs the command and resolves to its exit code. It never calls `process.exit`. */
    run: (context: CliCommandContextType) => Promise<ExitCodeType>;
};

/**
 * Every `codemap` subcommand, in the order `codemap --help` lists them.
 *
 * Later tasks add `ack`, `tasks`, `build`, `docs-check` and `init`
 * here.
 */
export const commandRegistry: readonly CliCommandType[] = [
    {
        name: "update",
        description: "Write the facts files for every source file",
        // Loaded on use, so `codemap --help` and the runCli bundle stay free of ts-morph.
        run: async (context) =>
            (
                await import("../load-commands/load-commands.js")
            ).runUpdateCommand(context),
    },
    {
        name: "check",
        description:
            "Fail when the facts or notes do not match the code (--format, --strict)",
        run: async (context) =>
            (await import("../load-commands/load-commands.js")).runCheckCommand(
                context,
            ),
    },
];
