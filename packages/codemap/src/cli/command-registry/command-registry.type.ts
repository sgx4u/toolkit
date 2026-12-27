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

    /** The environment variables the command may read; `{}` when the caller gave none. */
    env: Readonly<Record<string, string | undefined>>;

    /** The config file, absolute: `--config <path>` resolved against `cwd`, or `docs/graph/codemap.config.json` there. */
    configPath: string;

    /** Whether `--config` was given, so a command can refuse an option that contradicts it. */
    isConfigPathGiven: boolean;
};

/** One `codemap` subcommand: its name, a one-line description and its run function. */
export type CliCommandType = {
    /** The word after `codemap`, such as `update`. */
    name: string;

    /** One line for `codemap --help`. */
    description: string;

    /** Runs the command and resolves to its exit code. */
    run: (context: CliCommandContextType) => Promise<ExitCodeType>;
};
