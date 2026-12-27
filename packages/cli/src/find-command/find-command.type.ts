/** The command to find, and where. */
export type FindCommandArgumentsType = {
    /** A name that is searched on `PATH`, or a path. */
    command: string;
    /**
     * Where a relative path starts.
     *
     * @defaultValue `process.cwd()`
     */
    directory?: string;
    /**
     * Changes to the environment of this process, as `runCommand` takes them.
     * Its `PATH` is searched, and on Windows its `PATHEXT` is read.
     */
    environment?: Readonly<Record<string, string | undefined>>;
};
