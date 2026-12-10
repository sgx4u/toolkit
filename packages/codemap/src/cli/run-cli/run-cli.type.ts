/**
 * Where {@link runCli} writes text.
 *
 * `process.stdout` and `process.stderr` fit, and so does any object with a
 * `write` method, which is how tests capture the output.
 */
export type CliOutputType = {
    /** Writes one piece of text. The return value is ignored. */
    write: (text: string) => unknown;
};

/**
 * The code a `codemap` command exits with.
 *
 * `0` on success, `1` when the command found problems in the project, and
 * `2` when it was called wrongly or its config is bad.
 */
export type ExitCodeType = 0 | 1 | 2;

/** What {@link runCli} reads and where it writes. */
export type RunCliOptionsType = {
    /**
     * The arguments after the program name, such as
     * `process.argv.slice(2)`.
     */
    argv: readonly string[];

    /** Receives help, the version and a command's normal output. */
    stdout: CliOutputType;

    /** Receives usage errors and a command's problem reports. */
    stderr: CliOutputType;

    /**
     * The folder the command runs in, such as `process.cwd()`. A relative
     * `--config` path and the default config path resolve against it.
     */
    cwd: string;
};
