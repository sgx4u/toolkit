import type { ToolSchemaProviderType } from "../types/tool-schema-provider.type.js";
import type { ToolSchemaWarningType } from "../types/tool-schema-warning.type.js";

/**
 * The argument schema of a tool, as the Anthropic and MCP SDKs type it.
 */
export type ToolInputSchemaType = {
    /**
     * `"object"`. A schema whose root is something else is kept as it is,
     * with a warning on `type`.
     */
    type: "object";
    properties?: Record<string, object>;
    required?: string[];
    [keyword: string]: unknown;
};

/** The tool definition each provider takes. */
export type ToolDefinitionByProviderType = {
    /** A function tool of the OpenAI Responses API. */
    openai: {
        type: "function";
        name: string;
        description?: string;
        parameters: ToolInputSchemaType;
        strict: boolean;
    };
    /** A function tool of the OpenAI Chat Completions API. */
    "openai-chat": {
        type: "function";
        function: {
            name: string;
            description?: string;
            parameters: ToolInputSchemaType;
            strict: boolean;
        };
    };
    /** A tool of the Anthropic Messages API. */
    anthropic: {
        name: string;
        description?: string;
        input_schema: ToolInputSchemaType;
        strict: boolean;
    };
    /** A Gemini function declaration. */
    gemini: {
        name: string;
        description?: string;
        parametersJsonSchema: Record<string, unknown>;
    };
    /** An MCP tool. */
    mcp: {
        name: string;
        description?: string;
        inputSchema: ToolInputSchemaType;
    };
};

/** Arguments of `toTool`. */
export type ToToolArgumentsType<Provider extends ToolSchemaProviderType> = {
    /** The name the model calls the tool by. */
    name: string;
    /**
     * When the model should call the tool.
     *
     * @defaultValue none, and the tool has no description
     */
    description?: string;
    /**
     * The arguments of the tool: a JSON Schema, or a Standard JSON Schema
     * object such as a Zod schema.
     */
    schema: object;
    /** The provider whose tool shape and schema rules are used. */
    provider: Provider;
    /**
     * Whether OpenAI and Anthropic hold the arguments to the schema. `false`
     * sends the schema as it is, without the strict rules and limits. Gemini
     * and MCP have no such setting.
     *
     * @defaultValue true
     */
    strict?: boolean;
};

/** A provider tool and what its schema conversion changed. */
export type ToToolResultType<Provider extends ToolSchemaProviderType> = {
    /** The tool to send, or `undefined` when the schema could not be read. */
    tool: ToolDefinitionByProviderType[Provider] | undefined;
    /** Every change and every limit passed. */
    warnings: ToolSchemaWarningType[];
};
