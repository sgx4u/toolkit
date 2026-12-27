/** Arguments for {@link findFiles}. */
export type FindFilesArgumentsType = {
    /**
     * The folder to search. The results are relative to it.
     *
     * @defaultValue `process.cwd()`
     */
    directory?: string;
    /**
     * A glob for the files, or a list applied in order, where a glob that
     * starts with `!` takes files away. A list of only `!` globs takes them
     * away from `**`. `/` is the only separator. A glob is
     * relative to `directory`; an absolute one, or one that starts with `../`,
     * is refused.
     *
     * @defaultValue `"**"`
     */
    pattern?: string | readonly string[];
    /**
     * When `true`, `*` and `**` also match names that start with `.`.
     *
     * @defaultValue `false`
     */
    dot?: boolean;
    /**
     * When `true`, `pattern` compares letters without case. It does not change
     * how `.gitignore` rules compare.
     *
     * @defaultValue `false`
     */
    ignoreCase?: boolean;
    /**
     * When `true`, files and folders that `.gitignore` files ignore are left
     * out, and so is `.git`.
     *
     * @defaultValue `false`
     */
    usesGitIgnore?: boolean;
    /** Stops the search: the call rejects with the abort reason. */
    signal?: AbortSignal;
};
