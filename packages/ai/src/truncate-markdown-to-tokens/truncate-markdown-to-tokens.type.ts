import type { CountTokensType } from "../types/chunk.type.js";

/** What a truncation left out. */
export type TruncationOmittedType = {
    /** The blocks that are not in the result in full. A block kept in part counts. */
    blocks: number;
    /** About how many tokens were left out: the document's token count minus the kept part's. */
    tokens: number;
};

/** The arguments of `truncateMarkdownToTokens`. */
export type TruncateMarkdownToTokensArgumentsType = {
    /** The Markdown document to shorten. */
    markdown: string;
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
     * A language tag such as `"en"` or `"ja"`, used to find sentences.
     *
     * @defaultValue "en"
     */
    locale?: string;
    /**
     * Builds the note added after a shortened document. Return `""` to add
     * nothing.
     *
     * @defaultValue A comment such as `<!-- truncated: 3 blocks, ~120 tokens omitted -->`
     */
    marker?: (omitted: TruncationOmittedType) => string;
};

/** The result of `truncateMarkdownToTokens`. */
export type TruncateMarkdownToTokensResultType = {
    /** The kept start of the document, then the marker when a block was left out. */
    markdown: string;
    /** `false` when `markdown` is the input unchanged. */
    truncated: boolean;
    /** The blocks left out in full or in part. `0` when not truncated. */
    omittedBlocks: number;
    /** `countTokens(markdown)` of the result. Never more than `maxTokens`. */
    tokenCount: number;
};
