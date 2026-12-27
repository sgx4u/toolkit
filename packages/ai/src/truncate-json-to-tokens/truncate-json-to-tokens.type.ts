import type { CountTokensType } from "../types/chunk.type.js";
import type { JsonValueType } from "../chunk-json/chunk-json.type.js";

/** The arguments of `truncateJsonToTokens`. */
export type TruncateJsonToTokensArgumentsType = {
    /** The JSON value to shorten. */
    value: JsonValueType;
    /**
     * The most tokens the JSON text may hold. A positive integer.
     */
    maxTokens: number;
    /**
     * Counts the tokens of a text. Pass the tokenizer of your model for exact
     * sizes.
     *
     * @defaultValue `estimateTokenCount`
     */
    countTokens?: CountTokensType;
};

/** The result of `truncateJsonToTokens`. */
export type TruncateJsonToTokensResultType = {
    /** Valid JSON text of the kept value. */
    json: string;
    /** `false` when `json` is `JSON.stringify(value)` unchanged. */
    truncated: boolean;
    /** `countTokens(json)`. Never more than `maxTokens`. */
    tokenCount: number;
};
