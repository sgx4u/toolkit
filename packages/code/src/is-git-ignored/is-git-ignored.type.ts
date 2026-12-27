/** The arguments of `isGitIgnored`. */
export type IsGitIgnoredArgumentsType = {
    /**
     * The path to test, relative to the folder of the rules, with `/`
     * between its parts. A path that ends in `/` is a folder. Every other
     * path is a file.
     */
    path: string;
    /** The text of a `.gitignore` file, or its lines. */
    rules: string | readonly string[];
    /**
     * Whether the letters `A` to `Z` match in either case, also inside
     * `[...]`, as with `core.ignorecase` in git. Other letters, such as `é`,
     * match only themselves. One difference: git then never matches an
     * uppercase letter listed alone in `[...]`, as in `[A]`, or written
     * after a `\`. Here such a letter matches in either case.
     *
     * @defaultValue `false`
     */
    ignoreCase?: boolean;
};
