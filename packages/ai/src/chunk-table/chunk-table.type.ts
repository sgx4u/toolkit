import type { CountTokensType } from "../types/chunk.type.js";

/** How `chunkTable` writes a chunk. */
export type TableFormatType = "markdown" | "csv";

/** One chunk of a table. */
export type TableChunkType = {
    /** The chunk as a Markdown table or as CSV, with the header. */
    text: string;
    /**
     * The index of the first data row of the chunk, counting from 0. The
     * header is not a data row.
     */
    start: number;
    /** The index after the last data row of the chunk. */
    end: number;
    /** `countTokens(text)`. Never more than `maxTokens`. */
    tokenCount: number;
};

/** The table, as rows of cells or as delimited text. */
type TableSourceType =
    | {
          /**
           * The table as rows of cells. The first row is the header, unless
           * `header` is given.
           */
          rows: readonly (readonly string[])[];
          text?: undefined;
      }
    | {
          /**
           * The table as delimited text, such as CSV. A quoted field may hold
           * the delimiter, line breaks and quotes written twice. A blank line
           * is not a row.
           */
          text: string;
          rows?: undefined;
      };

/** The arguments of `chunkTable`. */
export type ChunkTableArgumentsType = TableSourceType & {
    /**
     * The header row, when `rows` holds only data rows, or when the header
     * of `text` is given separately.
     */
    header?: readonly string[];
    /**
     * The delimiter of `text`, and of CSV output. One or more characters,
     * without a quote or a line break.
     *
     * @defaultValue ","
     */
    delimiter?: string;
    /**
     * Whether each chunk is written as a Markdown table or as CSV.
     *
     * @defaultValue "markdown"
     */
    format?: TableFormatType;
    /**
     * The most tokens one chunk may hold. A positive integer.
     *
     * @defaultValue 800
     */
    maxTokens?: number;
    /**
     * The most tokens a chunk may repeat from the data rows at the end of
     * the chunk before it, in whole rows. A non-negative integer below
     * `maxTokens`. The header is not counted.
     *
     * @defaultValue 15% of `maxTokens`, rounded down (120 at 800)
     */
    overlapTokens?: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
    /**
     * A language tag such as `"en"` or `"ja"`, used to find sentences, words
     * and characters in a cell that has to be cut.
     *
     * @defaultValue "en"
     */
    locale?: string;
};
