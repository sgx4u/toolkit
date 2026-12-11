import { chunkMarkdownWithOptions } from "../chunk-markdown/chunk-markdown.js";
import { chunkTextWithOptions } from "../chunk-text/chunk-text.js";
import type { ChunkArgumentsType } from "../chunk-text/chunk-text.type.js";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { truncateMarkdownToTokens } from "../truncate-markdown-to-tokens/truncate-markdown-to-tokens.js";
import {
    assertOptionsRecord,
    resolveChunkOptions,
} from "../utils/resolve-chunk-options.util.js";
import type {
    BoundTruncateMarkdownArgumentsType,
    ChunkerType,
    CreateChunkerArgumentsType,
} from "./create-chunker.type.js";

/**
 * Returns chunking functions with `config` bound in as the defaults.
 *
 * A defined field on a later call replaces the stored default for that
 * call. An omitted field, or one set to `undefined`, keeps the stored
 * default. The token budget is `maxTokens` on the call, then a
 * `maxTokens` stored here, then the call's `preset`, then the stored
 * `preset`, then 800. `overlapTokens` uses the same order, so a preset
 * still supplies the size that was not set explicitly. A later `preset`
 * does not replace a `maxTokens` or `overlapTokens` that was set
 * explicitly. Two chunkers do not share option objects, and nothing is
 * written to module state. The package functions stay on their own
 * defaults. Validation runs now: a bad size or locale throws before the
 * chunker is returned.
 *
 * @throws {TypeError} When `config` is not an object, or `countTokens`, `locale`, or `preset` has the wrong type.
 * @throws {RangeError} When a stored size is out of range or `locale` is rejected.
 * @example
 * createChunker({ maxTokens: 200, overlapTokens: 20 }).chunkText({
 *     text: "hello",
 * }).length;
 * // 1
 */
export function createChunker(
    config?: CreateChunkerArgumentsType,
): ChunkerType {
    if (config !== undefined) {
        assertOptionsRecord(config, "config", "createChunker");
    }
    const stored = config === undefined ? {} : { ...config };
    const bound = resolveChunkOptions(
        undefined,
        stored,
        "createChunker",
        "config",
    );

    return {
        chunkText(chunkTextArguments: ChunkArgumentsType) {
            assertOptionsRecord(chunkTextArguments, "options", "chunkText");
            return chunkTextWithOptions(
                chunkTextArguments.text,
                resolveChunkOptions(
                    stored,
                    chunkTextArguments,
                    "chunkText",
                    "options",
                ),
            );
        },
        chunkMarkdown(chunkMarkdownArguments: ChunkArgumentsType) {
            assertOptionsRecord(
                chunkMarkdownArguments,
                "options",
                "chunkMarkdown",
            );
            return chunkMarkdownWithOptions(
                chunkMarkdownArguments.text,
                resolveChunkOptions(
                    stored,
                    chunkMarkdownArguments,
                    "chunkMarkdown",
                    "options",
                ),
            );
        },
        truncateMarkdownToTokens(
            truncateArguments: BoundTruncateMarkdownArgumentsType,
        ) {
            assertOptionsRecord(
                truncateArguments,
                "options",
                "truncateMarkdownToTokens",
            );
            return truncateMarkdownToTokens({
                markdown: truncateArguments.markdown,
                maxTokens:
                    truncateArguments.maxTokens !== undefined
                        ? truncateArguments.maxTokens
                        : bound.maxTokens,
                locale:
                    truncateArguments.locale !== undefined
                        ? truncateArguments.locale
                        : bound.locale,
                // The stored counter, not `bound.countTokens`: that one is
                // wrapped to report errors as `createChunker`, and the call
                // wraps it again under its own name.
                countTokens:
                    truncateArguments.countTokens !== undefined
                        ? truncateArguments.countTokens
                        : (stored.countTokens ?? estimateTokenCount),
                ...(truncateArguments.marker !== undefined
                    ? { marker: truncateArguments.marker }
                    : {}),
                ...(truncateArguments.minimumCodeLines !== undefined
                    ? {
                          minimumCodeLines: truncateArguments.minimumCodeLines,
                      }
                    : {}),
            });
        },
    };
}
