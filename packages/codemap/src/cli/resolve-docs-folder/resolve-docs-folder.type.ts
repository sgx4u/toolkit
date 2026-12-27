/** The docs folder a command works on. */
export type DocsFolderType = {
    /** The folder, absolute. */
    directory: string;

    /** The folder relative to the working folder, with `/`, to print in front of a page's path; empty for the working folder itself. */
    shownPath: string;

    /** Whether `--docs` named it. */
    isNamed: boolean;
};
