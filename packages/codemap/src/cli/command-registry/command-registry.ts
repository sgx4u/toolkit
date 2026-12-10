import type { CliOutputType, ExitCodeType } from "../run-cli/run-cli.type.js";

/** What a command receives when `codemap <name>` runs it. */
export type CliCommandContextType = {
    /** The arguments after the command name. */
    argv: readonly string[];

    /** Receives the command's normal output. */
    stdout: CliOutputType;

    /** Receives the command's problem reports. */
    stderr: CliOutputType;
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
 * Later tasks add `update`, `ack`, `tasks`, `build`, `check`, `docs-check`
 * and `init` here.
 */
export const commandRegistry: readonly CliCommandType[] = [];
