/** What kind of entry `findUp` looks for. */
export type FindUpEntryType = "file" | "directory" | "any";

/** Arguments for {@link findUp}. */
export type FindUpArgumentsType = {
    /**
     * The name to look for, or several. In one folder the first of the list
     * wins. A name may be a path, such as `".config/tool.json"`.
     */
    name: string | readonly string[];
    /**
     * Where the search starts. The path of a file also works: the search then
     * starts with the folder of that file.
     *
     * @defaultValue `process.cwd()`
     */
    directory?: string;
    /**
     * The last folder searched. It is `directory` or a folder above it.
     *
     * @defaultValue the root of the drive or file system
     */
    stopDirectory?: string;
    /**
     * Which entries count. A symbolic link counts as what it leads to.
     *
     * @defaultValue `"any"`
     */
    type?: FindUpEntryType;
};
