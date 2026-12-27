import type { ToolSchemaProviderType } from "../types/tool-schema-provider.type.js";
import type { ToolSchemaWarningType } from "../types/tool-schema-warning.type.js";

/** The providers that hold an answer to a JSON Schema. */
export type OutputFormatProviderType = Exclude<ToolSchemaProviderType, "mcp">;

/** The output format each provider takes. */
export type OutputFormatByProviderType = {
    /** `text.format` of the OpenAI Responses API. */
    openai: {
        type: "json_schema";
        name: string;
        description?: string;
        schema: Record<string, unknown>;
        strict: boolean;
    };
    /** `response_format` of the OpenAI Chat Completions API. */
    "openai-chat": {
        type: "json_schema";
        json_schema: {
            name: string;
            description?: string;
            schema: Record<string, unknown>;
            strict: boolean;
        };
    };
    /** `output_config.format` of the Anthropic Messages API. */
    anthropic: { type: "json_schema"; schema: Record<string, unknown> };
    /** Two fields of the generation config of Gemini. */
    gemini: {
        responseMimeType: "application/json";
        responseJsonSchema: Record<string, unknown>;
    };
};

/** Arguments of `toOutputFormat`. */
export type ToOutputFormatArgumentsType<
    Provider extends OutputFormatProviderType,
> = {
    /** The name of the format, which OpenAI asks for. */
    name: string;
    /** What the answer is for. Only OpenAI reads it. */
    description?: string;
    /**
     * The answer to write: a JSON Schema, or a Standard JSON Schema object such
     * as a Zod schema.
     */
    schema: object;
    /** The provider whose shape and schema rules are used. */
    provider: Provider;
    /**
     * Whether OpenAI holds the answer to the schema.
     *
     * @defaultValue true
     */
    strict?: boolean;
};

/** An output format and what its schema conversion changed. */
export type ToOutputFormatResultType<
    Provider extends OutputFormatProviderType,
> = {
    /** The format to send, or `undefined` when the schema could not be read. */
    format: OutputFormatByProviderType[Provider] | undefined;
    /** Every change and every limit passed. */
    warnings: ToolSchemaWarningType[];
};
