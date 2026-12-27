/** Where {@link runCli} writes text. */
export type CliOutputType = {
    /** Writes one piece of text. The return value is ignored. */
    write: (text: string) => unknown;
};

/** The code a `codemap` command exits with. */
export type ExitCodeType = 0 | 1 | 2;

/** What {@link runCli} reads and where it writes. */
export type RunCliOptionsType = {
    /**
     * The arguments after the program name, such as `process.argv.slice(2)`.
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

    /**
     * The environment variables a command may read, such as `process.env`.
     * `runCli` never reads `process` itself.
     * @defaultValue `{}`
     */
    env?: Readonly<Record<string, string | undefined>>;
};
