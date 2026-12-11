import type {
    ChunkArgumentsType,
    ChunkPresetType,
    ChunkType,
    CountTokensType,
} from "../chunk-text/chunk-text.type.js";
import type {
    TruncateMarkdownToTokensArgumentsType,
    TruncateMarkdownToTokensResultType,
} from "../truncate-markdown-to-tokens/truncate-markdown-to-tokens.type.js";

/**
 * Defaults stored by `createChunker`.
 *
 * A defined field on a later call replaces the stored default for that
 * call. An omitted field, or one set to `undefined`, keeps the stored
 * default. A later `preset` does not replace a `maxTokens` or
 * `overlapTokens` that was set explicitly here. There is no
 * module-level copy of this object.
 */
export type CreateChunkerArgumentsType = {
    /**
     * Default hard ceiling, in tokens.
     *
     * @defaultValue 800
     */
    maxTokens?: number;

    /**
     * Default overlap, in tokens.
     *
     * @defaultValue 120
     */
    overlapTokens?: number;

    /**
     * Default token counter.
     *
     * @defaultValue estimateTokenCount
     */
    countTokens?: CountTokensType;

    /**
     * Default BCP 47 tag for sentence, word, and grapheme boundaries.
     *
     * Also used when the chunker's `truncateMarkdownToTokens` splits a
     * paragraph or list item, unless that call passes its own `locale`.
     * The standalone function defaults to `"en"`.
     *
     * @defaultValue "en"
     */
    locale?: string;

    /**
     * Default size pair. Explicit sizes on this object replace it.
     * A later call's `preset` does not replace a `maxTokens` or
     * `overlapTokens` that was set explicitly here.
     *
     * @defaultValue "default"
     */
    preset?: ChunkPresetType;
};

/**
 * `truncateMarkdownToTokens` with the chunker's `maxTokens` already applied.
 *
 * A defined `maxTokens` on the call replaces the stored ceiling.
 */
export type BoundTruncateMarkdownArgumentsType = Omit<
    TruncateMarkdownToTokensArgumentsType,
    "maxTokens"
> & {
    /**
     * Hard ceiling, in tokens. Falls back to the chunker's `maxTokens`.
     *
     * @defaultValue the chunker's maxTokens
     */
    maxTokens?: number;
};

/** Functions returned by `createChunker`. They do not share mutable state. */
export type ChunkerType = {
    /** Splits plain text. A defined call field replaces the stored default. */
    chunkText: (chunkTextArguments: ChunkArgumentsType) => ChunkType[];

    /** Splits Markdown. A defined call field replaces the stored default. */
    chunkMarkdown: (chunkMarkdownArguments: ChunkArgumentsType) => ChunkType[];

    /** Trims Markdown. `maxTokens`, `countTokens`, and `locale` fall back to the chunker. */
    truncateMarkdownToTokens: (
        truncateArguments: BoundTruncateMarkdownArgumentsType,
    ) => TruncateMarkdownToTokensResultType;
};
