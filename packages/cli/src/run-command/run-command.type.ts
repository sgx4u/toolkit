/** What to run and how, for `runCommand` and `streamCommandLines`. */
export type CommandArgumentsType = {
    /**
     * The program: a name that is searched on `PATH`, or a path. A relative
     * path starts at `directory`.
     */
    command: string;
    /**
     * The arguments, each given to the program as one argument, as written.
     * No shell reads them. A NUL character is refused.
     *
     * @defaultValue `[]`
     */
    arguments?: readonly string[];
    /**
     * The folder the program starts in.
     *
     * @defaultValue `process.cwd()`
     */
    directory?: string;
    /**
     * Changes to the environment of the program. A name with `undefined` is
     * removed, and a name that holds `=` is a `RangeError`. On Windows, names
     * are matched without regard to case, so `PATH` replaces `Path`, and the program still gets `PATH`, `TEMP`,
     * `USERNAME`, `USERPROFILE`, `SystemRoot` and a few other variables of
     * the system from this process: give `""` to blank one. `command` is
     * searched on the `PATH` of the environment as changed here.
     */
    environment?: Readonly<Record<string, string | undefined>>;
    /**
     * Whether the program starts with the environment of this process. With
     * `false` it gets only `environment`, so a command given by name is found
     * only when `environment` has a `PATH`. On Windows the program still gets
     * `PATH`, `TEMP`, `USERNAME`, `USERPROFILE`, `SystemRoot` and a few other
     * variables of the system from this process.
     *
     * @defaultValue `true`
     */
    inheritsEnvironment?: boolean;
    /**
     * What the program reads from its standard input, which is then closed.
     * Without it, standard input is empty, not the terminal. A program that
     * does not read all of it is not an error.
     */
    input?: string | Uint8Array;
    /**
     * Stops the program and everything it started. A signal that has already
     * aborted starts nothing. An abort after the program has ended changes
     * nothing.
     */
    signal?: AbortSignal;
    /**
     * How long the program may run, in milliseconds: above 0 and at most
     * 2147483647. When it passes, the program and everything it started are
     * stopped.
     *
     * @defaultValue no limit
     */
    timeout?: number;
    /**
     * How long a program that is being stopped has to end by itself before it
     * is forced, in milliseconds: 0 to 2147483647. It has no effect on
     * Windows, which forces at once.
     *
     * @defaultValue `5000`
     */
    killGracePeriod?: number;
    /**
     * The most bytes of each of stdout and stderr that are kept: an integer
     * from 1 to 268435456. The program keeps running when it writes more.
     *
     * @defaultValue `10485760` (10 MiB)
     */
    maximumOutputSize?: number;
};

/** What a program wrote. */
export type CommandOutputType<Stdout = string> = {
    /** Standard output, with its last line break. */
    stdout: Stdout;
    /** Standard error, read as UTF-8. */
    stderr: string;
    /** Whether a part of `stdout` or `stderr` was left out for its size. */
    isTruncated: boolean;
    /** `false` when a pipe was still open when reading stopped. */
    isOutputComplete: boolean;
};

/** Why a command did not succeed. */
export type CommandFailureReasonType =
    | "exitCode"
    | "signal"
    | "timeout"
    | "aborted"
    | "commandNotFound"
    | "notExecutable"
    | "directoryNotFound"
    | "invalidArgument"
    | "argumentsTooLong";

/** How a command ended, and what it wrote. */
export type CommandResultType<Stdout = string> = CommandOutputType<Stdout> &
    (
        | {
              /** The program ended with exit code 0 and was not stopped. */
              success: true;
              exitCode: 0;
          }
        | {
              success: false;
              /** The first thing that went wrong. */
              reason: CommandFailureReasonType;
              /** One sentence, without arguments or environment values. */
              message: string;
              /** `undefined` when the program did not start or did not exit with a code. */
              exitCode: number | undefined;
              /** The signal that ended the program, when one did. */
              signal: NodeJS.Signals | undefined;
          }
    );
