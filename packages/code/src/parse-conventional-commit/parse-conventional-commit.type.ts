/** One footer of a conventional commit. */
export type ConventionalCommitFooterType = {
    /** The footer token, such as `Reviewed-by` or `BREAKING CHANGE`. */
    token: string;
    /** The footer value, which may span lines. */
    value: string;
};

/** A parsed conventional commit. */
export type ConventionalCommitType = {
    /** The type, such as `feat` or `fix`. */
    type: string;
    /** The scope, or `undefined` when the header has none. */
    scope: string | undefined;
    /** Whether the header has `!` or a breaking footer is present. */
    breaking: boolean;
    /** The short description after `: `. */
    description: string;
    /** The body after one blank line, or `undefined` when there is none. */
    body: string | undefined;
    /** Footers in order. */
    footers: ConventionalCommitFooterType[];
};
