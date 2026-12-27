import type { CountTokensType } from "../types/chunk.type.js";

/** What `truncateDiffToTokens` left out. */
export type DiffTruncationOmittedType = {
    /** The number of paths in `omittedPaths`: the files with nothing kept. */
    files: number;
    /** About how many tokens were left out: the diff's token count minus the kept part's. */
    tokens: number;
};

/** The arguments of `truncateDiffToTokens`. */
export type TruncateDiffToTokensArgumentsType = {
    /** A unified diff, such as the output of `git diff`. */
    diff: string;
    /**
     * The most tokens the result may hold, the marker included. A positive
     * integer.
     */
    maxTokens: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /**
     * Builds the note written after a shortened diff. Return `""` to add
     * nothing. A note that starts with a space, `+` or `-` can be read as a
     * line of the diff.
     *
     * @defaultValue A note such as `[truncated: 2 files left out, ~120 tokens omitted]`
     */
    marker?: (omitted: DiffTruncationOmittedType) => string;
};

/** The result of `truncateDiffToTokens`. */
export type TruncateDiffToTokensResultType = {
    /**
     * The kept part of the diff, in its order, then the marker when lines were
     * left out.
     */
    diff: string;
    /** `false` when `diff` is the input unchanged. */
    truncated: boolean;
    /** `countTokens(diff)` of the result. Never more than `maxTokens`. */
    tokenCount: number;
    /**
     * The files that are in the result with some of their lines left out: the
     * new path, or the old one of a deleted file, without `a/` or `b/`.
     */
    cutPaths: string[];
    /** The files with nothing in the result, not even their header. */
    omittedPaths: string[];
};
